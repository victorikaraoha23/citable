import { readJsonBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
import { hasWorkspaceAccess } from "@/lib/security/auth";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, draft, gap, source, chunk, question } from "@/lib/db";
import { embedText } from "@/lib/embedding/embed";
import { askWorkspaceQuestion } from "@/lib/ask-workspace-question";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface DraftPayload { title: string; body: string; notes?: string }

function parseDraft(text: string): DraftPayload {
  try {
    const value = JSON.parse(text) as Record<string, unknown>;
    if (value.format === "citable-draft-v1" && typeof value.title === "string" && typeof value.body === "string") {
      return { title: value.title, body: value.body, notes: typeof value.notes === "string" ? value.notes : "" };
    }
  } catch { /* Legacy drafts contain plain text. */ }
  return { title: "Approved answer", body: text };
}

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await readJsonBody(req, 8_000);
    const draftId = typeof body.draftId === "string" ? body.draftId : "";
    const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
    if (!draftId || !workspaceId) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "draftId and workspaceId are required" } }, { status: 400 });
    }

    if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    const db = getDb();
    const [row] = await db.select({ draftRow: draft, gapRow: gap, questionId: gap.questionId })
      .from(draft).innerJoin(gap, eq(gap.id, draft.gapId))
      .where(and(eq(draft.id, draftId), eq(gap.workspaceId, workspaceId)));
    if (!row || row.draftRow.approvedAt || row.gapRow.status === "closed") {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Unapproved draft not found" } }, { status: 404 });
    }

    const payload = parseDraft(row.draftRow.text);
    const title = payload.title.trim().slice(0, 180) || "Approved answer";
    const content = payload.body.trim();
    if (!content) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Draft answer is empty" } }, { status: 400 });

    // Generate the vector before writing, so provider failures cannot leave partial records.
    const embedding = await embedText(content);
    if (!embedding.length || !embedding.every(Number.isFinite)) throw new Error("Invalid embedding vector");

    const result = await db.transaction(async (tx) => {
      const [newSource] = await tx.insert(source).values({
        workspaceId, title, kind: "draft", rawText: content, status: "ready",
      }).returning();
      const [newChunk] = await tx.insert(chunk).values({
        sourceId: newSource.id, ordinal: 0, text: content,
        embedding: JSON.stringify(embedding), anchor: `source-${newSource.id}#chunk-0`,
      }).returning();
      await tx.update(gap).set({ status: "closed" })
        .where(and(eq(gap.id, row.gapRow.id), eq(gap.workspaceId, workspaceId)));
      await tx.update(draft).set({ approvedAt: new Date() }).where(eq(draft.id, draftId));
      return { newSource, newChunk };
    });

    // Re-run the exact customer question against the newly approved knowledge.
    // This creates a fresh answer record and applies the normal retrieval/citation rules.
    let reanswer: Awaited<ReturnType<typeof askWorkspaceQuestion>> | null = null;
    try {
      const [originalQuestion] = await db.select({ text: question.text }).from(question).where(eq(question.id, row.questionId)).limit(1);
      if (originalQuestion) reanswer = await askWorkspaceQuestion(workspaceId, originalQuestion.text, "web", row.questionId);
    } catch (reanswerError) {
      console.error("Knowledge was approved, but the original question could not be re-answered:", reanswerError);
    }

    return NextResponse.json({
      reanswer: reanswer && reanswer.status === 200 ? {
        answer: reanswer.answer,
        citations: reanswer.citations,
        confidence: reanswer.confidence,
        covered: reanswer.covered,
      } : null,
      source: { id: result.newSource.id, title: result.newSource.title },
      chunk: { id: result.newChunk.id, text: result.newChunk.text, sourceId: result.newChunk.sourceId },
      gap: { id: row.gapRow.id, status: "closed" },
    });
  } catch (err) {
    if (isRequestBodyTooLarge(err)) return NextResponse.json({ error: { code: "REQUEST_TOO_LARGE", message: "Request body is too large." } }, { status: 413 });
    if (isRequestBodyInvalid(err)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be a valid JSON object." } }, { status: 400 });
    console.error("Draft approval API failed:", err);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not approve draft. No partial knowledge-base entry was created." } }, { status: 500 });
  }
}
