export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { embedText } from "@/lib/embedding/embed";
import { generateAnswer } from "@/lib/llm/answer";
import { shouldCreateGap } from "@/lib/gaps/detect-gap";
import { cosineSimilarity } from "@/lib/retrieval/similarity";
import { getDb, chunk as chunkTable, source as sourceTable, question, answer, gap as gapTable } from "@/lib/db";
import { eq } from "drizzle-orm";

const TOP_K = 6;

interface StoredChunk {
  id: string;
  text: string;
  embedding: number[];
  sourceId: string;
}

export async function POST(req: Request): Promise<Response> {
  try {
    const { question: questionText, workspaceId } = await req.json();
    if (!workspaceId || typeof workspaceId !== "string") {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } },
        { status: 400 }
      );
    }
    if (!questionText || typeof questionText !== "string" || !questionText.trim()) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Question is required" } },
        { status: 400 }
      );
    }

    const db = getDb();

    const rows = await db
      .select({ id: chunkTable.id, text: chunkTable.text, embedding: chunkTable.embedding, sourceId: chunkTable.sourceId })
      .from(chunkTable)
      .innerJoin(sourceTable, eq(sourceTable.id, chunkTable.sourceId))
      .where(eq(sourceTable.workspaceId, workspaceId))
      .limit(1000);

    const allChunks: StoredChunk[] = (rows as any[]).map((r) => ({
      id: r.id,
      text: r.text,
      embedding: r.embedding ? JSON.parse(r.embedding) : [],
      sourceId: r.sourceId,
    }));

    const queryEmbedding = await embedText(questionText);

    const scored = allChunks
      .map((c) => ({ ...c, score: cosineSimilarity(queryEmbedding, c.embedding) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, TOP_K);

    const topChunks = scored.map((s) => ({ id: s.id, text: s.text }));
    const topScores = scored.map((s) => s.score);

    const result = await generateAnswer(questionText, topChunks);
    const gapResult = shouldCreateGap(result, topScores);

    const [qRow] = await db
      .insert(question)
      .values({
        workspaceId,
        text: questionText,
        channel: "web",
      })
      .returning();

    await db.insert(answer).values({
      questionId: qRow.id,
      text: result.answer,
      confidence: Math.round(result.confidence * 100),
      citations: result.citations,
    });

    let gapRow = null;
    if (gapResult.isGap) {
      const [gRow] = await db
        .insert(gapTable)
        .values({
          questionId: qRow.id,
          workspaceId,
          reason: gapResult.reason,
          status: "open",
        })
        .returning();
      gapRow = { id: gRow.id, reason: gRow.reason, status: gRow.status };
    }

    return NextResponse.json({
      answer: result.answer,
      citations: result.citations,
      confidence: result.confidence,
      covered: result.covered,
      gap: gapRow,
    });
  } catch (err) {
    console.error("Ask API failed:", err);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
