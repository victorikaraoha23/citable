import { embedText } from "@/lib/embedding/embed";
import { generateAnswer } from "@/lib/llm/answer";
import { shouldCreateGap } from "@/lib/gaps/detect-gap";
import { cosineSimilarity } from "@/lib/retrieval/similarity";
import { verifyCitations } from "@/lib/retrieval/verify-citations";
import { getDb, chunk as chunkTable, source as sourceTable, question, answer, gap as gapTable, draft as draftTable } from "@/lib/db";
import { generateDraft } from "@/lib/llm/draft";
import { eq, and, gte, count } from "drizzle-orm";

const TOP_K = 6;
const MAX_WORKSPACE_CHUNKS = 5000;
const MAX_DAILY_QUESTIONS = 100;

interface StoredChunk {
  id: string;
  text: string;
  embedding: number[];
  sourceId: string;
  sourceTitle: string;
  anchor: string | null;
}

export async function askWorkspaceQuestion(workspaceId: string, questionText: string, channel: "web" | "widget" = "web") {
  const db = getDb();
  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const [usage] = await db.select({ total: count() }).from(question)
    .where(and(eq(question.workspaceId, workspaceId), gte(question.askedAt, dayStart)));
  const [widgetUsage] = channel === "widget"
    ? await db.select({ total: count() }).from(question).where(and(eq(question.workspaceId, workspaceId), eq(question.channel, "widget"), gte(question.askedAt, dayStart)))
    : [{ total: 0 }];
  if (usage.total >= MAX_DAILY_QUESTIONS || (channel === "widget" && widgetUsage.total >= 50)) {
    return { status: 429 as const, error: { code: "DAILY_LIMIT_REACHED", message: channel === "widget" && widgetUsage.total >= 50 ? "This website chat has reached its 50-question daily limit. Please try again tomorrow." : `This workspace has reached its ${MAX_DAILY_QUESTIONS}-question daily limit. Try again tomorrow.` } };
  }

  const rows = await db
    .select({ id: chunkTable.id, text: chunkTable.text, embedding: chunkTable.embedding, sourceId: chunkTable.sourceId, sourceTitle: sourceTable.title, anchor: chunkTable.anchor })
    .from(chunkTable)
    .innerJoin(sourceTable, eq(sourceTable.id, chunkTable.sourceId))
    .where(eq(sourceTable.workspaceId, workspaceId))
    .limit(MAX_WORKSPACE_CHUNKS);

  const allChunks: StoredChunk[] = rows.flatMap((row) => {
    if (!row.embedding) return [];
    try {
      const embedding: unknown = JSON.parse(row.embedding);
      if (!Array.isArray(embedding) || !embedding.every((v) => typeof v === "number" && Number.isFinite(v))) return [];
      return [{ id: row.id, text: row.text, embedding, sourceId: row.sourceId, sourceTitle: row.sourceTitle, anchor: row.anchor }];
    } catch { return []; }
  });

  const queryEmbedding = await embedText(questionText);
  const scored = allChunks.map((item) => ({ ...item, score: cosineSimilarity(queryEmbedding, item.embedding) }))
    .filter((item) => Number.isFinite(item.score)).sort((a, b) => b.score - a.score).slice(0, TOP_K);
  const retrieved = scored.map(({ id, text, sourceId, sourceTitle, anchor }) => ({ id, text, sourceId, sourceTitle, anchor }));
  const modelResult = await generateAnswer(questionText, retrieved.map(({ id, text }) => ({ id, text })));
  const citations = verifyCitations(modelResult.citations, retrieved);
  const retrievalScore = scored[0]?.score ?? 0;
  const evidenceConfidence = Math.max(0, Math.min(1, (retrievalScore + 1) / 2));
  const confidence = citations.length && modelResult.covered ? Math.min(modelResult.confidence, evidenceConfidence) : 0;
  const result = {
    answer: citations.length && modelResult.covered ? modelResult.answer : "",
    citations,
    confidence,
    covered: Boolean(modelResult.covered && citations.length > 0),
  };
  const gapResult = shouldCreateGap(result, scored.map((item) => item.score));

  const [qRow] = await db.insert(question).values({ workspaceId, text: questionText, channel }).returning();
  await db.insert(answer).values({ questionId: qRow.id, text: result.answer, confidence: Math.round(result.confidence * 100), citations: result.citations });

  let gapRow = null;
  if (gapResult.isGap) {
    const [gRow] = await db.insert(gapTable).values({ questionId: qRow.id, workspaceId, reason: gapResult.reason, status: "open" }).returning();
    gapRow = { id: gRow.id, reason: gRow.reason, status: gRow.status };
    try {
      const proposal = await generateDraft(questionText, retrieved.map(({ id, text }) => ({ id, text })));
      if (proposal.title.trim() && proposal.body.trim()) {
        await db.insert(draftTable).values({ gapId: gRow.id, text: JSON.stringify({
          format: "citable-draft-v1", title: proposal.title.trim().slice(0, 180),
          body: proposal.body.trim().slice(0, 12000), notes: proposal.notes.trim().slice(0, 3000),
        }) });
        await db.update(gapTable).set({ status: "drafted" }).where(eq(gapTable.id, gRow.id));
        gapRow = { id: gRow.id, reason: gRow.reason, status: "drafted" };
      }
    } catch (draftError) {
      console.error("Automatic gap draft failed; gap remains available for manual retry:", draftError);
    }
  }
  return { status: 200 as const, answer: result.answer, citations: result.citations, confidence: result.confidence, covered: result.covered, gap: gapRow };
}
