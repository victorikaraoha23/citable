export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { extractSourceText } from "@/lib/ingest/parse-source";
import { chunkText } from "@/lib/chunk-text";
import { embedText } from "@/lib/embedding/embed";
import { getDb, source, chunk } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function GET(req: Request): Promise<Response> {
  try {

    const url = new URL(req.url);
    const workspaceId = url.searchParams.get("workspaceId");
    if (!workspaceId) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } },
        { status: 400 }
      );
    }

    const db = getDb();
    const rows = await db
      .select()
      .from(source)
      .where(eq(source.workspaceId, workspaceId))
      .orderBy(source.addedAt);

    return NextResponse.json({ sources: rows });
  } catch (err) {
    console.error("Sources API failed:", err);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request): Promise<Response> {
  try {

    const body = await req.json();
    const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const kind = typeof body.kind === "string" ? body.kind : "";
    const content = typeof body.content === "string" ? body.content : "";

    if (!workspaceId || !title || !["md", "draft"].includes(kind) || !content.trim() || content.length > 2_000_000) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "workspaceId, title, kind, and content are required" } },
        { status: 400 }
      );
    }

    const db = getDb();

    // Parse raw text from source
    const rawText = await extractSourceText(kind, content);

    // Create source record
    const [newSource] = await db
      .insert(source)
      .values({
        workspaceId,
        title,
        kind,
        rawText,
        status: "processing",
      })
      .returning();

    try {
      const chunks = chunkText(rawText, 400, 50);
      if (chunks.length === 0) throw new Error("Source contains no extractable text");

      const newChunks = [];
      for (const c of chunks) {
        const embedding = await embedText(c.text);
        if (!Array.isArray(embedding) || embedding.length === 0 || !embedding.every(Number.isFinite)) {
          throw new Error("Embedding provider returned an invalid vector");
        }
        const [newChunk] = await db.insert(chunk).values({
          sourceId: newSource.id,
          ordinal: c.ordinal,
          text: c.text,
          embedding: JSON.stringify(embedding),
          anchor: `source-${newSource.id}#chunk-${c.ordinal}`,
        }).returning();
        newChunks.push({ ...newChunk, embedding });
      }

      await db.update(source).set({ status: "ready" }).where(eq(source.id, newSource.id));
      return NextResponse.json({
        source: { id: newSource.id, title: newSource.title, kind: newSource.kind, status: "ready" },
        chunks: newChunks,
      });
    } catch (processingError) {
      // Never expose a partially indexed source to retrieval.
      await db.delete(chunk).where(eq(chunk.sourceId, newSource.id));
      await db.update(source).set({ status: "failed" }).where(eq(source.id, newSource.id));
      throw processingError;
    }

  } catch (err) {
    console.error("Sources API failed:", err);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
