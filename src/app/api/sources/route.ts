import { readJsonBody, readFormDataBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
import { hasWorkspaceAccess } from "@/lib/security/auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { extractSourceText } from "@/lib/ingest/parse-source";
import { MAX_PDF_BYTES } from "@/lib/ingest/parse-pdf";
import { chunkText } from "@/lib/chunk-text";
import { embedTexts } from "@/lib/embedding/embed";
import { getDb, source, chunk, processingJob } from "@/lib/db";
import { desc, eq } from "drizzle-orm";
import { enqueueIngestion } from "@/lib/queue/qstash";
import { validateCrawlUrl } from "@/lib/ingest/website-crawler";

const MAX_TEXT_BYTES = 2_000_000;
const MAX_URL_LENGTH = 2048;
const MAX_CHUNKS_PER_SOURCE = 50;
const EMBEDDING_BATCH_SIZE = 16;
export const maxDuration = 60;

export async function GET(req: Request): Promise<Response> {
  try {
    const workspaceId = new URL(req.url).searchParams.get("workspaceId");
    if (!workspaceId) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } }, { status: 400 });
    if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    const rows = await getDb().select({ id: source.id, title: source.title, kind: source.kind, addedAt: source.addedAt, status: source.status, errorCode: source.errorCode, errorMessage: source.errorMessage, canonicalUrl: source.canonicalUrl, processedAt: source.processedAt }).from(source).where(eq(source.workspaceId, workspaceId)).orderBy(desc(source.addedAt));
    return NextResponse.json({ sources: rows });
  } catch (err) {
    console.error("Sources API failed:", err);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const contentType = req.headers.get("content-type") || "";
    let workspaceId = "";
    let title = "";
    let kind = "";
    let rawText = "";

    if (contentType.includes("multipart/form-data")) {
      const form = await readFormDataBody(req, MAX_PDF_BYTES + 128_000);
      workspaceId = String(form.get("workspaceId") || "");
      if (!workspaceId) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required." } }, { status: 400 });
      if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
      title = String(form.get("title") || "").trim();
      const file = form.get("file");
      if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Choose a PDF file to import." } }, { status: 400 });
      }
      if (file.size > MAX_PDF_BYTES) return NextResponse.json({ error: { code: "FILE_TOO_LARGE", message: "PDF files must be 4 MB or smaller." } }, { status: 413 });
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Choose a PDF file." } }, { status: 400 });
      }
      kind = "pdf";
      title = title || file.name.replace(/\.pdf$/i, "");
      rawText = await extractSourceText(kind, Buffer.from(await file.arrayBuffer()));
    } else {
      const body = await readJsonBody(req, MAX_TEXT_BYTES + 16_000);
      workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
      if (!workspaceId) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required." } }, { status: 400 });
      if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
      title = typeof body.title === "string" ? body.title.trim() : "";
      kind = typeof body.kind === "string" ? body.kind : "";
      const content = typeof body.content === "string" ? body.content : "";
      if (kind === "url") {
        if (!content || content.length > MAX_URL_LENGTH) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Enter a valid website URL." } }, { status: 400 });
        const canonicalUrl = await validateCrawlUrl(content);
        const db = getDb();
        const created = await db.transaction(async (tx) => {
          const [record] = await tx.insert(source).values({
            workspaceId,
            title: title.trim().slice(0, 180) || new URL(canonicalUrl).hostname,
            kind: "website",
            rawText: "",
            canonicalUrl,
            status: "queued",
            extractionMetadata: { provider: "local-crawler", pageLimit: 20 },
          }).returning();
          if (!record) throw new Error("Website source could not be created.");
          const [job] = await tx.insert(processingJob).values({
            workspaceId, sourceId: record.id, type: "ingest", status: "queued",
          }).returning();
          if (!job) throw new Error("Website ingestion job could not be created.");
          return { record, job };
        });
        try {
          await enqueueIngestion(created.job.id);
        } catch (error) {
          await db.delete(source).where(eq(source.id, created.record.id));
          throw error;
        }
        return NextResponse.json({
          source: { id: created.record.id, title: created.record.title, kind: "website", status: "queued" },
          pageLimit: 20,
        }, { status: 202 });
      } else {
        if (!["md", "draft"].includes(kind) || !content.trim() || Buffer.byteLength(content, "utf8") > MAX_TEXT_BYTES) {
          return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Add Markdown or draft text (maximum 2 MB)." } }, { status: 400 });
        }
        rawText = await extractSourceText(kind, content);
      }
    }

    if (!workspaceId || !title || !rawText.trim()) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "A workspace and source title are required." } }, { status: 400 });
    }

    const normalizedTitle = title.trim().slice(0, 180);
    if (!normalizedTitle) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "A source title is required." } }, { status: 400 });

    const chunks = chunkText(rawText, 400, 50);
    if (!chunks.length) throw new Error("Source contains no extractable text.");
    if (chunks.length > MAX_CHUNKS_PER_SOURCE) {
      return NextResponse.json({ error: { code: "SOURCE_TOO_LARGE", message: "This document is too large to process in one import. Split it into smaller documents (maximum 50 sections)." } }, { status: 413 });
    }

    // Generate all vectors before writing anything. The final source + chunk
    // rows are committed together, so a provider failure cannot leave a
    // partially indexed source that looks usable to retrieval.
    const vectors: number[][] = [];
    for (let offset = 0; offset < chunks.length; offset += EMBEDDING_BATCH_SIZE) {
      const batch = chunks.slice(offset, offset + EMBEDDING_BATCH_SIZE);
      vectors.push(...await embedTexts(batch.map(item => item.text)));
    }
    if (vectors.length !== chunks.length) throw new Error("Embedding provider returned an incomplete result.");

    const db = getDb();
    const created = await db.transaction(async tx => {
      const [newSource] = await tx.insert(source).values({ workspaceId, title: normalizedTitle, kind, rawText, status: "ready" }).returning();
      if (!newSource) throw new Error("Source could not be saved.");
      await tx.insert(chunk).values(chunks.map((item, index) => ({
        sourceId: newSource.id, ordinal: item.ordinal, text: item.text,
        embedding: JSON.stringify(vectors[index]), anchor: `source-${newSource.id}#chunk-${item.ordinal}`,
      })));
      return newSource;
    });
    return NextResponse.json({ source: { id: created.id, title: normalizedTitle, kind, status: "ready" }, chunkCount: chunks.length }, { status: 201 });
  } catch (err) {
    if (isRequestBodyTooLarge(err)) return NextResponse.json({ error: { code: "FILE_TOO_LARGE", message: "Uploads must be within the endpoint size limit." } }, { status: 413 });
    if (isRequestBodyInvalid(err)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be valid JSON or multipart form data." } }, { status: 400 });
    const message = err instanceof Error ? err.message : "Unable to import this source.";
    const tooLarge = /too large|4 MB|2 MB|50 sections/i.test(message);
    const invalidInput = /enter a valid|choose a|public HTTP|private or local|address is not allowed|website returned an error|redirected too many|no readable text|selectable text|supported webpage|source contains no extractable|workspace and source title|PDF could not be read|PDF has no selectable|not a valid PDF|PDFs are limited/i.test(message);
    const status = tooLarge ? 413 : invalidInput ? 400 : 500;
    console.error("Sources API failed:", err);
    return NextResponse.json({ error: {
      code: tooLarge ? "SOURCE_TOO_LARGE" : invalidInput ? "SOURCE_IMPORT_INVALID" : "SOURCE_IMPORT_FAILED",
      message: status === 500 ? "Citable could not finish processing this document. No partial source was saved. Please try again." : message,
    } }, { status });
  }
}
