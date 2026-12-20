import { hasWorkspaceAccess } from "@/lib/security/workspace-access";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getDb, gap, question, answer, draft } from "@/lib/db";
import { eq, desc, and, or } from "drizzle-orm";

interface DraftView { title: string; body: string; notes: string }
function parseDraft(text: string): DraftView {
  try {
    const value = JSON.parse(text) as Record<string, unknown>;
    if (value.format === "citable-draft-v1") return {
      title: typeof value.title === "string" ? value.title : "",
      body: typeof value.body === "string" ? value.body : "",
      notes: typeof value.notes === "string" ? value.notes : "",
    };
  } catch { /* Legacy plain-text draft. */ }
  return { title: "Suggested answer", body: text, notes: "" };
}

export async function GET(req: Request): Promise<Response> {
  try {
    const workspaceId = new URL(req.url).searchParams.get("workspaceId");
    if (!workspaceId) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } }, { status: 400 });

    if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    const db = getDb();
    const rows = await db.select({
      id: gap.id, reason: gap.reason, status: gap.status, createdAt: gap.createdAt,
      questionText: question.text, answerText: answer.text, confidence: answer.confidence,
      draftId: draft.id, draftText: draft.text,
    }).from(gap)
      .innerJoin(question, eq(question.id, gap.questionId))
      .leftJoin(answer, eq(answer.questionId, question.id))
      .leftJoin(draft, eq(draft.gapId, gap.id))
      .where(and(eq(gap.workspaceId, workspaceId), or(eq(gap.status, "open"), eq(gap.status, "drafted"))))
      .orderBy(desc(gap.createdAt));

    return NextResponse.json({ gaps: rows.map((row) => ({
      id: row.id, questionText: row.questionText, answerText: row.answerText ?? "",
      confidence: row.confidence ?? 0, reason: row.reason, status: row.status,
      draftId: row.draftId ?? null,
      draft: row.draftText ? parseDraft(row.draftText) : null,
    })) });
  } catch (err) {
    console.error("Gaps API failed:", err);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } }, { status: 500 });
  }
}
