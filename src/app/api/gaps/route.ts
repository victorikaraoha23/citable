export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getDb, gap, question, draft } from "@/lib/db";
import { eq, desc, and } from "drizzle-orm";

export async function GET(req: Request): Promise<Response> {
  try {
    const workspaceId = new URL(req.url).searchParams.get("workspaceId");
    if (!workspaceId) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } }, { status: 400 });
    }

    const db = getDb();

    const rows = await db
      .select({
        id: gap.id,
        questionId: gap.questionId,
        workspaceId: gap.workspaceId,
        reason: gap.reason,
        status: gap.status,
        createdAt: gap.createdAt,
        question: question,
        draft: draft,
      })
      .from(gap)
      .where(and(eq(gap.workspaceId, workspaceId), eq(gap.status, "open")))
      .leftJoin(question, eq(gap.questionId, question.id))
      .leftJoin(draft, eq(draft.gapId, gap.id))
      .orderBy(desc(gap.createdAt));

    return NextResponse.json({ gaps: rows.map((row) => ({
      id: row.id,
      questionText: row.question?.text ?? "",
      reason: row.reason,
      status: row.status,
      draftId: row.draft?.id ?? null,
      draftText: row.draft?.text ?? null,
    })) });
  } catch (err) {
    console.error("Gaps API failed:", err);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
