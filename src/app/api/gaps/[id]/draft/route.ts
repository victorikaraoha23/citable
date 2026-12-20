import { hasWorkspaceAccess } from "@/lib/security/workspace-access";
import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb, chunk, draft, gap, question, source } from "@/lib/db";
import { embedText } from "@/lib/embedding/embed";
import { cosineSimilarity } from "@/lib/retrieval/similarity";
import { generateDraft } from "@/lib/llm/draft";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CHUNKS = 5000;

export async function POST(
  req: Request,
  context: { params: { id: string } }
): Promise<Response> {
  try {
    const body = await req.json();
    const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
    if (!workspaceId || !context.params.id) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } }, { status: 400 });
    }

    if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    const db = getDb();
    const [gapRow] = await db.select().from(gap)
      .where(and(eq(gap.id, context.params.id), eq(gap.workspaceId, workspaceId)));
    if (!gapRow || gapRow.status === "closed") {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Open gap not found" } }, { status: 404 });
    }

    const [questionRow] = await db.select().from(question)
      .where(and(eq(question.id, gapRow.questionId), eq(question.workspaceId, workspaceId)));
    if (!questionRow) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Question not found" } }, { status: 404 });
    }

    const rows = await db.select({
      id: chunk.id, text: chunk.text, embedding: chunk.embedding,
    }).from(chunk).innerJoin(source, eq(source.id, chunk.sourceId))
      .where(and(eq(source.workspaceId, workspaceId), eq(source.status, "ready")))
      .limit(MAX_CHUNKS);

    const queryVector = await embedText(questionRow.text);
    const closest = rows.flatMap((row) => {
      if (!row.embedding) return [];
      try {
        const vector: unknown = JSON.parse(row.embedding);
        if (!Array.isArray(vector) || !vector.every((n) => typeof n === "number" && Number.isFinite(n))) return [];
        return [{ id: row.id, text: row.text, score: cosineSimilarity(queryVector, vector) }];
      } catch { return []; }
    }).sort((a, b) => b.score - a.score).slice(0, 6).map(({ id, text }) => ({ id, text }));

    const result = await generateDraft(questionRow.text, closest);
    if (!result.title.trim() || !result.body.trim()) {
      throw new Error("Draft generator returned an empty title or body");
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
    console.error("Gap draft generation failed:", err);
    return NextResponse.json({ error: { code: "DRAFT_FAILED", message: "Could not generate a draft. Please try again." } }, { status: 500 });
  }
}
