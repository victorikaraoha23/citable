import { embedText } from "@/lib/embedding/embed";
import { generateAnswer } from "@/lib/llm/answer";
import { shouldCreateGap } from "@/lib/gaps/detect-gap";
import { cosineSimilarity } from "@/lib/retrieval/similarity";
import { verifyCitations } from "@/lib/retrieval/verify-citations";
import { calculateAssessmentConfidence } from "@/lib/gaps/assessment-confidence";
import { getDb, chunk as chunkTable, source as sourceTable, question, answer, gap as gapTable, draft as draftTable } from "@/lib/db";
import { generateDraft } from "@/lib/llm/draft";
import { eq, and, gte, count, gt, asc, sql } from "drizzle-orm";

const TOP_K = 6;
const CHUNK_BATCH_SIZE = 500;
const MAX_DAILY_QUESTIONS = 100;
const MAX_DAILY_WIDGET_QUESTIONS = 50;

interface StoredChunk {
  id: string;
  text: string;
  embedding: number[];
  sourceId: string;
  sourceTitle: string;
  anchor: string | null;
}

async function reserveQuestion(workspaceId: string, questionText: string, channel: "web" | "widget") {
  const db = getDb();
  return db.transaction(async (tx) => {
    // Serialize quota checks per workspace. The transaction-scoped lock is
    // released automatically on commit/rollback and works across app instances.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${workspaceId}, 0))`);
    const dayStart = new Date();
    dayStart.setUTCHours(0, 0, 0, 0);
    const [usage] = await tx.select({ total: count() }).from(question)
      .where(and(eq(question.workspaceId, workspaceId), gte(question.askedAt, dayStart)));
    const [widgetUsage] = channel === "widget"
      ? await tx.select({ total: count() }).from(question).where(and(
        eq(question.workspaceId, workspaceId),
        eq(question.channel, "widget"),
        gte(question.askedAt, dayStart),
      ))
      : [{ total: 0 }];
    if (usage.total >= MAX_DAILY_QUESTIONS) return { row: null, limit: "workspace" as const };
    if (channel === "widget" && widgetUsage.total >= MAX_DAILY_WIDGET_QUESTIONS) return { row: null, limit: "widget" as const };

    // Count attempts, not only successful model responses, so provider failures
    // cannot be used to bypass the daily cost guard.
    const [row] = await tx.insert(question).values({ workspaceId, text: questionText, channel }).returning();
    return { row, limit: null };
  });
}

function parseEmbedding(value: string | null): number[] | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.length > 0
      && parsed.every((item) => typeof item === "number" && Number.isFinite(item))
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export async function askWorkspaceQuestion(workspaceId: string, questionText: string, channel: "web" | "widget" = "web") {
  const reservation = await reserveQuestion(workspaceId, questionText, channel);
  if (!reservation.row) {
    const isWidgetLimit = reservation.limit === "widget";
    return {
      status: 429 as const,
      error: {
        code: "DAILY_LIMIT_REACHED",
        message: isWidgetLimit
          ? "This website chat has reached its 50-question daily limit. Please try again tomorrow."
          : `This workspace has reached its ${MAX_DAILY_QUESTIONS}-question daily limit. Try again tomorrow.`,
      },
    };
  }
  const questionRow = reservation.row;
  const queryEmbedding = await embedText(questionText);

  // Walk the complete workspace in stable UUID order. Only the best TOP_K
  // candidates remain in memory, so large workspaces are not silently cut off
  // at an arbitrary first page or loaded as one unbounded array.
  let lastId: string | undefined;
  let best: Array<StoredChunk & { score: number }> = [];
  let hasMore = true;
  while (hasMore) {
    const rows = await getDb()
      .select({
        id: chunkTable.id,
        text: chunkTable.text,
        embedding: chunkTable.embedding,
        sourceId: chunkTable.sourceId,
        sourceTitle: sourceTable.title,
        anchor: chunkTable.anchor,
      })
      .from(chunkTable)
      .innerJoin(sourceTable, eq(sourceTable.id, chunkTable.sourceId))
      .where(lastId
        ? and(eq(sourceTable.workspaceId, workspaceId), eq(sourceTable.status, "ready"), gt(chunkTable.id, lastId))
        : and(eq(sourceTable.workspaceId, workspaceId), eq(sourceTable.status, "ready")))
      .orderBy(asc(chunkTable.id))
      .limit(CHUNK_BATCH_SIZE);

    if (rows.length === 0) break;
    lastId = rows[rows.length - 1].id;

    for (const row of rows) {
      const embedding = parseEmbedding(row.embedding);
      if (!embedding) continue;
      const score = cosineSimilarity(queryEmbedding, embedding);
      if (!Number.isFinite(score)) continue;
      best.push({
        id: row.id,
        text: row.text,
        embedding,
        sourceId: row.sourceId,
        sourceTitle: row.sourceTitle,
        anchor: row.anchor,
        score,
      });
    }
    best.sort((a, b) => b.score - a.score);
    if (best.length > TOP_K) best.length = TOP_K;
    if (rows.length < CHUNK_BATCH_SIZE) hasMore = false;
  }

  const scored = best;
  const retrieved = scored.map(({ id, text, sourceId, sourceTitle, anchor }) => ({ id, text, sourceId, sourceTitle, anchor }));
  const modelResult = await generateAnswer(questionText, retrieved.map(({ id, text, sourceId, sourceTitle, anchor }) => ({
    id, text, sourceId, sourceTitle, sourceUrl: anchor?.startsWith("http") ? anchor : undefined, anchor,
  })));
  const citations = verifyCitations(modelResult.citations, retrieved);
  const retrievalScore = scored[0]?.score ?? 0;
  const hasVerifiedAnswer = modelResult.covered && citations.length > 0;
  const confidence = calculateAssessmentConfidence({
    modelConfidence: modelResult.confidence,
    covered: modelResult.covered,
    hasVerifiedCitations: citations.length > 0,
    hasRetrievedEvidence: scored.length > 0,
    retrievalScore,
  });
  const result = {
    answer: hasVerifiedAnswer ? modelResult.answer : "",
    citations,
    confidence,
    covered: hasVerifiedAnswer,
  };
  const gapResult = shouldCreateGap(result, scored.map((item) => item.score));

  await getDb().insert(answer).values({
    questionId: questionRow.id,
    text: result.answer,
    confidence: Math.round(result.confidence * 100),
    citations: result.citations,
  });

  let gapRow = null;
  if (gapResult.isGap) {
    const [gRow] = await getDb().insert(gapTable).values({
      questionId: questionRow.id,
      workspaceId,
      reason: gapResult.reason,
      status: "open",
    }).returning();
    gapRow = { id: gRow.id, reason: gRow.reason, status: gRow.status };
    try {
      const proposal = await generateDraft(questionText, retrieved.map(({ id, text, sourceTitle, anchor }) => ({ id, text, sourceTitle, sourceUrl: anchor?.startsWith("http") ? anchor : undefined, anchor })));
      if (proposal.title.trim() && proposal.body.trim()) {
        await getDb().insert(draftTable).values({
          gapId: gRow.id,
          text: JSON.stringify({
            format: "citable-draft-v1",
            title: proposal.title.trim().slice(0, 180),
            body: proposal.body.trim().slice(0, 12000),
            notes: proposal.notes.trim().slice(0, 3000),
          }),
        });
        await getDb().update(gapTable).set({ status: "drafted" }).where(eq(gapTable.id, gRow.id));
        gapRow = { id: gRow.id, reason: gRow.reason, status: "drafted" };
      }
    } catch (draftError) {
      console.error("Automatic gap draft failed; gap remains available for manual retry:", draftError);
    }
  }
  return {
    status: 200 as const,
    answer: result.answer,
    citations: result.citations,
    confidence: result.confidence,
    covered: result.covered,
    gap: gapRow,
  };
}
