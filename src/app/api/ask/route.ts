export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth/token";
import { embedText } from "@/lib/embedding/embed";
import { generateAnswer } from "@/lib/llm/answer";
import { shouldCreateGap } from "@/lib/gaps/detect-gap";
import { cosineSimilarity } from "@/lib/retrieval/similarity";
import { getDb, chunk as chunkTable, question, answer, gap as gapTable } from "@/lib/db";

const TOP_K = 6;

interface StoredChunk {
  id: string;
  text: string;
  embedding: number[];
  sourceId: string;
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
    const payload = await verifyToken(token);

    if (!payload.workspaceId) {
      return NextResponse.json(
        { error: { code: "INTERNAL_ERROR", message: "User has no workspace" } },
        { status: 500 }
      );
    }

    const { question: questionText } = await req.json();
    if (!questionText) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Question is required" } },
        { status: 400 }
      );
    }

    const db = getDb();

    // Get all chunks (MVP: filter by workspace in production via source join)
    const rows = await db.select().from(chunkTable);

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

    // Save question
    const [qRow] = await db
      .insert(question)
      .values({
        workspaceId: payload.workspaceId,
        text: questionText,
        channel: "web",
      })
      .returning();

    // Save answer
    await db.insert(answer).values({
      questionId: qRow.id,
      text: result.answer,
      confidence: Math.round(result.confidence * 100),
      citations: result.citations,
    });

    // Save gap if needed
    let gapRow = null;
    if (gapResult.isGap) {
      const [gRow] = await db
        .insert(gapTable)
        .values({
          questionId: qRow.id,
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
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
