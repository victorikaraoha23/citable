import { readJsonBody, readFormDataBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
import { hasWorkspaceAccess } from "@/lib/security/workspace-access";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { extractSourceText } from "@/lib/ingest/parse-source";
import { fetchUrlText } from "@/lib/ingest/fetch-url";
import { MAX_PDF_BYTES } from "@/lib/ingest/parse-pdf";
import { chunkText } from "@/lib/chunk-text";
import { embedText } from "@/lib/embedding/embed";
import { getDb, source, chunk } from "@/lib/db";
import { eq } from "drizzle-orm";

const MAX_TEXT_BYTES = 2_000_000;
const MAX_URL_LENGTH = 2048;

export async function GET(req: Request): Promise<Response> {
  try {
    const workspaceId = new URL(req.url).searchParams.get("workspaceId");
    if (!workspaceId) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } }, { status: 400 });
    if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    const rows = await getDb().select({ id: source.id, title: source.title, kind: source.kind, addedAt: source.addedAt, status: source.status }).from(source).where(eq(source.workspaceId, workspaceId)).orderBy(source.addedAt);
    return NextResponse.json({ sources: rows });
  } catch (err) {
    console.error("Sources API failed:", err);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  let newSourceId: string | undefined;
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
        const fetched = await fetchUrlText(content);
        title = title || fetched.title;
        rawText = `Source URL: ${fetched.canonicalUrl}\n\n${fetched.text}`;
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

    const db = getDb();
    const [newSource] = await db.insert(source).values({ workspaceId, title, kind, rawText, status: "processing" }).returning();
    newSourceId = newSource.id;

    const chunks = chunkText(rawText, 400, 50);
    if (!chunks.length) throw new Error("Source contains no extractable text.");
    let chunkCount = 0;
    for (const item of chunks) {
      const embedding = await embedText(item.text);
      if (!Array.isArray(embedding) || !embedding.length || !embedding.every(Number.isFinite)) throw new Error("Embedding provider returned an invalid vector.");
      await db.insert(chunk).values({
        sourceId: newSource.id, ordinal: item.ordinal, text: item.text,
        embedding: JSON.stringify(embedding), anchor: `source-${newSource.id}#chunk-${item.ordinal}`,
      });
      chunkCount += 1;
    }
    await db.update(source).set({ status: "ready" }).where(eq(source.id, newSource.id));
    return NextResponse.json({ source: { id: newSource.id, title, kind, status: "ready" }, chunkCount });
  } catch (err) {
    if (isRequestBodyTooLarge(err)) return NextResponse.json({ error: { code: "FILE_TOO_LARGE", message: "Uploads must be within the endpoint size limit." } }, { status: 413 });
    if (isRequestBodyInvalid(err)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be valid JSON or multipart form data." } }, { status: 400 });
    if (newSourceId) {
      const db = getDb();
      // Hide the source from retrieval before attempting cleanup. If chunk
      // deletion fails, the failed source status still prevents partial
      // embeddings from being returned to customers or used in answers.
      try {
        await db.update(source).set({ status: "failed" }).where(eq(source.id, newSourceId));
      } catch (cleanupError) {
        console.error("Could not mark failed source import:", cleanupError);
      }
      try {
        await db.delete(chunk).where(eq(chunk.sourceId, newSourceId));
      } catch (cleanupError) {
        console.error("Could not remove partial source chunks:", cleanupError);
      }
    }
    const message = err instanceof Error ? err.message : "Unable to import this source.";
    const status = newSourceId ? 500 : /too large|4 MB|2 MB/.test(message) ? 413 : 400;
    console.error("Sources API failed:", err);
    return NextResponse.json({ error: { code: "SOURCE_IMPORT_FAILED", message } }, { status });
  }
}
