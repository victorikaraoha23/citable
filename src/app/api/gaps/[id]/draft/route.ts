import { readJsonBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
import { hasWorkspaceAccess } from "@/lib/security/auth";
import { NextResponse } from "next/server";
import { and, desc, eq, gt, asc } from "drizzle-orm";
import { getDb, chunk, draft, gap, question, source } from "@/lib/db";
import { embedText } from "@/lib/embedding/embed";
import { cosineSimilarity } from "@/lib/retrieval/similarity";
import { generateDraft } from "@/lib/llm/draft";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHUNK_BATCH_SIZE = 500;

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const { id } = await context.params;
    const body = await readJsonBody(req, 20_000);
    const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
    if (!workspaceId || !id) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } }, { status: 400 });
    }

    if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    const db = getDb();
    const [gapRow] = await db.select().from(gap)
      .where(and(eq(gap.id, id), eq(gap.workspaceId, workspaceId)));
    if (!gapRow || gapRow.status === "closed") {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Open gap not found" } }, { status: 404 });
    }

    const [questionRow] = await db.select().from(question)
      .where(and(eq(question.id, gapRow.questionId), eq(question.workspaceId, workspaceId)));
    if (!questionRow) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Question not found" } }, { status: 404 });
    }

    const manualTitle = typeof body.title === "string" ? body.title.trim() : "";
    const manualBody = typeof body.body === "string" ? body.body.trim() : "";
    let result: { title: string; body: string; notes: string };
    if (manualBody) {
      const notes = typeof body.notes === "string" ? body.notes.trim() : "Written and supplied by the workspace owner.";
      if (!manualTitle || manualTitle.length > 180 || manualBody.length > 12000 || notes.length > 3000) {
        return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "A title and answer are required. Keep the title under 180 characters and answer under 12,000 characters." } }, { status: 400 });
      }
      result = { title: manualTitle, body: manualBody, notes };
    } else {
      const queryVector = await embedText(questionRow.text);
      let lastId: string | undefined;
      let hasMore = true;
      let best: Array<{ id: string; text: string; sourceTitle: string; sourceUrl: string | null; anchor: string | null; score: number }> = [];
      while (hasMore) {
        const rows = await db.select({
          id: chunk.id, text: chunk.text, embedding: chunk.embedding, sourceTitle: source.title, canonicalUrl: source.canonicalUrl, anchor: chunk.anchor,
        }).from(chunk).innerJoin(source, eq(source.id, chunk.sourceId))
          .where(lastId
            ? and(eq(source.workspaceId, workspaceId), eq(source.status, "ready"), gt(chunk.id, lastId))
            : and(eq(source.workspaceId, workspaceId), eq(source.status, "ready")))
          .orderBy(asc(chunk.id))
          .limit(CHUNK_BATCH_SIZE);
  
        if (rows.length === 0) break;
        lastId = rows[rows.length - 1].id;
        for (const row of rows) {
          if (!row.embedding) continue;
          try {
            const vector: unknown = JSON.parse(row.embedding);
            if (!Array.isArray(vector) || !vector.length || !vector.every((n) => typeof n === "number" && Number.isFinite(n))) continue;
            const score = cosineSimilarity(queryVector, vector);
            if (Number.isFinite(score)) best.push({ id: row.id, text: row.text, sourceTitle: row.sourceTitle, sourceUrl: row.canonicalUrl, anchor: row.anchor, score });
          } catch { /* Skip malformed legacy embeddings. */ }
        }
        best.sort((a, b) => b.score - a.score);
        if (best.length > 6) best.length = 6;
        if (rows.length < CHUNK_BATCH_SIZE) hasMore = false;
      }
      const closest = best.map(({ id, text, sourceTitle, sourceUrl, anchor }) => ({ id, text, sourceTitle, sourceUrl: sourceUrl || undefined, anchor }));
  
      const result = await generateDraft(questionRow.text, closest);
      if (!result.title.trim() || !result.body.trim()) {
        throw new Error("Draft generator returned an empty title or body");
      }
    }

    // Keep the existing schema migration-free; structured JSON preserves title/body/notes.
    const storedText = JSON.stringify({
      format: "citable-draft-v1",
      title: result.title.trim().slice(0, 180),
      body: result.body.trim().slice(0, 12000),
      notes: result.notes.trim().slice(0, 3000),
    });

    const [existing] = await db.select().from(draft)
      .where(eq(draft.gapId, gapRow.id)).orderBy(desc(draft.approvedAt)).limit(1);

    let saved;
    if (existing && !existing.approvedAt) {
      [saved] = await db.update(draft).set({ text: storedText })
        .where(eq(draft.id, existing.id)).returning();
    } else {
      [saved] = await db.insert(draft).values({ gapId: gapRow.id, text: storedText }).returning();
    }
    await db.update(gap).set({ status: "drafted" })
      .where(and(eq(gap.id, gapRow.id), eq(gap.workspaceId, workspaceId)));

    return NextResponse.json({
      draft: { id: saved.id, title: result.title, body: result.body, notes: result.notes },
      gap: { id: gapRow.id, status: "drafted" },
    });
  } catch (err) {
    if (isRequestBodyTooLarge(err)) return NextResponse.json({ error: { code: "REQUEST_TOO_LARGE", message: "Request body is too large." } }, { status: 413 });
    if (isRequestBodyInvalid(err)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be a valid JSON object." } }, { status: 400 });
    console.error("Gap draft generation failed:", err);
    return NextResponse.json({ error: { code: "DRAFT_FAILED", message: "Could not generate a draft. Please try again." } }, { status: 500 });
  }
}
