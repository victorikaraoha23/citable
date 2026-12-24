import { NextResponse } from "next/server";
import { Receiver } from "@upstash/qstash";
import { and, eq, sql } from "drizzle-orm";
import { createHash } from "node:crypto";
import { getDb, source, chunk, sourceSection, processingJob } from "@/lib/db";
import { getSourceBucket } from "@/lib/storage/blob";
import { enqueueIngestion } from "@/lib/queue/qstash";
import { normalizeSections } from "@/lib/ingest/sections";
import { chunkText } from "@/lib/chunk-text";
import { embedTexts } from "@/lib/embedding/embed";
import { crawlWebsite } from "@/lib/ingest/website-crawler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMBEDDING_BATCH_SIZE = 16;
const MAX_CHUNKS = 50;
const LOCK_TIMEOUT_MS = 60 * 1000;

type IngestionMessage = { jobId?: unknown };

async function verifyRequest(req: Request, body: string): Promise<boolean> {
  const signature = req.headers.get("upstash-signature");
  const currentSigningKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
  const nextSigningKey = process.env.QSTASH_NEXT_SIGNING_KEY;
  const appUrl = process.env.APP_URL;
  if (!signature || !currentSigningKey || !nextSigningKey || !appUrl) return false;
  const receiver = new Receiver({ currentSigningKey, nextSigningKey, devMode: process.env.NODE_ENV !== "production" && process.env.QSTASH_DEV === "1" });
  const url = new URL("/api/jobs/ingest", appUrl).toString();
  try {
    await receiver.verify({ signature, body, url });
    return true;
  } catch {
    return false;
  }
}

export async function POST(req: Request): Promise<Response> {
  const body = await req.text();
  if (!(await verifyRequest(req, body))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let message: IngestionMessage;
  try {
    message = JSON.parse(body) as IngestionMessage;
  } catch {
    return NextResponse.json({ error: "Invalid job payload" }, { status: 400 });
  }
  const jobId = typeof message.jobId === "string" ? message.jobId : "";
  if (!UUID.test(jobId)) return NextResponse.json({ error: "Invalid job ID" }, { status: 400 });

  const db = getDb();
  let lockedJob: typeof processingJob.$inferSelect | undefined;
  let busyLockedAt: Date | null = null;
  try {
    const claim = await db.transaction(async (tx) => {
      const [job] = await tx.select().from(processingJob).where(eq(processingJob.id, jobId)).limit(1).for("update");
      if (!job || job.status === "completed" || job.status === "failed") return { job: undefined, busyUntil: null };
      if (job.status === "processing" && job.lockedAt && Date.now() - job.lockedAt.getTime() < LOCK_TIMEOUT_MS) {
        return { job: undefined, busyUntil: job.lockedAt };
      }
      const [updated] = await tx.update(processingJob).set({
        status: "processing",
        attemptCount: sql`${processingJob.attemptCount} + 1`,
        lockedAt: new Date(),
        updatedAt: new Date(),
      }).where(eq(processingJob.id, jobId)).returning();
      await tx.update(source).set({ status: "processing", errorCode: null, errorMessage: null }).where(eq(source.id, job.sourceId));
      return { job: updated, busyUntil: null };
    });
    lockedJob = claim.job;
    busyLockedAt = claim.busyUntil;
  } catch (error) {
    console.error("Could not lock ingestion job:", error);
    return NextResponse.json({ error: "Could not start ingestion" }, { status: 500 });
  }

  if (busyLockedAt) {
    try {
      await enqueueIngestion(jobId, {
        delaySeconds: 75,
        deduplicationId: `citable-ingest-${jobId}-lease-${busyLockedAt.getTime()}`,
      });
    } catch (error) {
      console.error("Could not schedule lease recovery:", error);
      return NextResponse.json({ error: "Could not schedule job recovery" }, { status: 503 });
    }
    return NextResponse.json({ ok: true, deferred: true });
  }
  if (!lockedJob) return NextResponse.json({ ok: true, skipped: true });

  try {
    const [record] = await db.select().from(source).where(and(eq(source.id, lockedJob.sourceId), eq(source.workspaceId, lockedJob.workspaceId))).limit(1);
    if (!record) throw new Error("The source record could not be found.");
    let extracted: { kind: string; text: string; extractionMethod: string; mimeType: string | null };
    let sections: Array<{ ordinal: number; title: string | null; headingPath: string[]; content: string; url?: string }>;
    let chunks: Array<{ ordinal: number; text: string; url?: string }>;
    if (record.kind === "website") {
      if (!record.canonicalUrl) throw new Error("The website URL is missing.");
      const metadata = record.extractionMetadata && typeof record.extractionMetadata === "object"
        ? record.extractionMetadata as Record<string, unknown> : {};
      const crawl = await crawlWebsite(record.canonicalUrl, 20);
      await db.update(source).set({
        extractionMetadata: { ...metadata, provider: "local-crawler", pageLimit: 20, crawlErrors: crawl.errors.slice(0, 20) },
      }).where(eq(source.id, record.id));
      const pageSections = crawl.pages.flatMap((page) =>
        normalizeSections(page.markdown).map((section) => ({ ...section, url: page.url })),
      );
      const pageChunks = crawl.pages.flatMap((page) =>
        chunkText("# " + page.title + "\n\nSource URL: " + page.url + "\n\n" + page.markdown, 400, 50)
          .map((item) => ({ ...item, url: page.url })),
      );
      if (pageSections.length > 250) throw new Error("This website has too many sections for one import. Import a smaller section of the site.");
      sections = pageSections.map((section, ordinal) => ({ ...section, ordinal }));
      chunks = pageChunks.map((item, ordinal) => ({ ...item, ordinal }));
      extracted = {
        kind: "website",
        text: crawl.pages.map((page) => "# " + page.title + "\nSource URL: " + page.url + "\n\n" + page.markdown).join("\n\n---\n\n"),
        extractionMethod: "local-same-origin-crawler",
        mimeType: "text/markdown",
      };
      if (chunks.length > MAX_CHUNKS) throw new Error("This website has more content than the current import limit. Import a smaller section of the site.");
    } else {
      if (!record.storageKey) throw new Error("The uploaded source could not be found.");
      const object = await getSourceBucket().get(record.storageKey);
      const buffer = Buffer.from(await new Response(object.body).arrayBuffer());
      if (buffer.length !== record.byteSize) throw new Error("The stored file size does not match the uploaded file.");
      const { extractDocument } = await import("@/lib/ingest/parse-document");
      extracted = await extractDocument(buffer, record.mimeType || object.contentType, record.originalFilename || record.title);
      sections = normalizeSections(extracted.text);
      chunks = chunkText(extracted.text, 400, 50);
    }
    if (!sections.length || !chunks.length) throw new Error("No readable sections were found in this source.");
    const digest = createHash("sha256").update(extracted.text).digest("hex");
    if (chunks.length > MAX_CHUNKS) {
      throw new Error("This document is too large to index in one import. Split it into smaller documents.");
    }
    const vectors: number[][] = [];
    for (let offset = 0; offset < chunks.length; offset += EMBEDDING_BATCH_SIZE) {
      vectors.push(...await embedTexts(chunks.slice(offset, offset + EMBEDDING_BATCH_SIZE).map((item) => `Source name: ${record.title}\n\n${item.text}`)));
    }
    if (vectors.length !== chunks.length || vectors.some((vector) => vector.length !== 1536)) {
      throw new Error("The embedding provider returned vectors with an unexpected dimension.");
    }

    await db.transaction(async (tx) => {
      await tx.delete(chunk).where(eq(chunk.sourceId, record.id));
      await tx.delete(sourceSection).where(eq(sourceSection.sourceId, record.id));
      await tx.insert(sourceSection).values(sections.map((section) => ({
        sourceId: record.id,
        ordinal: section.ordinal,
        title: section.title,
        headingPath: section.headingPath,
        content: section.content,
        url: section.url || null,
        metadata: { extractionMethod: extracted.extractionMethod },
      })));
      await tx.insert(chunk).values(chunks.map((item, index) => ({
        sourceId: record.id,
        ordinal: item.ordinal,
        text: item.text,
        embedding: JSON.stringify(vectors[index]),
        embeddingVector: vectors[index],
        anchor: item.url || `source-${record.id}#chunk-${item.ordinal}`,
      })));
      await tx.update(source).set({
        rawText: extracted.text,
        kind: extracted.kind,
        mimeType: extracted.mimeType,
        canonicalUrl: record.canonicalUrl,
        contentHash: digest,
        extractionMetadata: {
          extractionMethod: extracted.extractionMethod,
          sectionCount: sections.length,
          chunkCount: chunks.length,
          originalMimeType: record.mimeType,
          ...(record.kind === "website" ? {
            provider: "local-crawler",
            pageCount: [...new Set(sections.map((section) => section.url).filter(Boolean))].length,
            pageUrls: [...new Set(sections.map((section) => section.url).filter((url): url is string => Boolean(url)))],
          } : {}),
        },
        processedAt: new Date(),
        status: "ready",
        errorCode: null,
        errorMessage: null,
      }).where(eq(source.id, record.id));
      await tx.update(processingJob).set({
        status: "completed",
        lockedAt: null,
        lastError: null,
        updatedAt: new Date(),
      }).where(eq(processingJob.id, lockedJob!.id));
    });

    return NextResponse.json({ ok: true, sourceId: record.id, sectionCount: sections.length, chunkCount: chunks.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Source processing failed.";
    const exhausted = lockedJob.attemptCount >= lockedJob.maxAttempts;
    console.error("Source ingestion failed:", { jobId, attempt: lockedJob.attemptCount, error });
    await db.transaction(async (tx) => {
      await tx.update(processingJob).set({
        status: exhausted ? "failed" : "queued",
        lockedAt: null,
        lastError: message.slice(0, 1000),
        updatedAt: new Date(),
      }).where(eq(processingJob.id, lockedJob!.id));
      if (exhausted) {
        const [failedSource] = await tx.select({ kind: source.kind }).from(source).where(eq(source.id, lockedJob!.sourceId)).limit(1);
        const isWebsite = failedSource?.kind === "website";
        const safeFileError = /^(This |No readable|The file|Source files|The extracted|Unsupported)/i.test(message)
          ? message.slice(0, 500)
          : "Citable could not process this file. Check that it is a supported format and contains readable text, then try again.";
        await tx.update(source).set({
          status: "failed",
          errorCode: "INGESTION_FAILED",
          errorMessage: isWebsite
            ? "Citable could not read this website. Check that the URL is public, does not require sign-in, and allows automated requests."
            : safeFileError,
        }).where(eq(source.id, lockedJob!.sourceId));
      }
    });
    return NextResponse.json({ error: "Source processing failed" }, { status: exhausted ? 200 : 503 });
  }
}
