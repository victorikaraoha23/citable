export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth/token";
import { extractSourceText } from "@/lib/ingest/parse-source";
import { chunkText } from "@/lib/chunk-text";
import { embedText } from "@/lib/embedding/embed";
import { getDb, source, chunk } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function GET(req: Request): Promise<Response> {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Missing or invalid token" } },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    await verifyToken(token);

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
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Missing or invalid token" } },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    await verifyToken(token);

    const { workspaceId, title, kind, content } = await req.json();

    if (!workspaceId || !title || !kind || !content) {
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

    // Chunk the text
    const chunks = chunkText(rawText, 400, 50);

    // Embed and store each chunk
    const newChunks = [];
    for (const c of chunks) {
      const embedding = await embedText(c.text);
      const [newChunk] = await db
        .insert(chunk)
        .values({
          sourceId: newSource.id,
          ordinal: c.ordinal,
          text: c.text,
          embedding: JSON.stringify(embedding),
          anchor: `source-${newSource.id}#chunk-${c.ordinal}`,
        })
        .returning();
      newChunks.push({
        ...newChunk,
        embedding,
      });
    }

    await db
      .update(source)
      .set({ status: "ready" })
      .where(eq(source.id, newSource.id));

    return NextResponse.json({
      source: { id: newSource.id, title: newSource.title, kind: newSource.kind },
      chunks: newChunks,
    });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
