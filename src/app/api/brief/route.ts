import { hasWorkspaceAccess } from "@/lib/security/workspace-access";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getDb, gap, source, question } from "@/lib/db";
import { eq, gte, and } from "drizzle-orm";
import { summarizeWeeklyBrief } from "@/lib/brief/summarize";

export async function GET(req: Request): Promise<Response> {
  try {

    const url = new URL(req.url);
    const workspaceId = url.searchParams.get("workspaceId");
    if (!workspaceId) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } },
        { status: 400 }
      );
    }

    if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    const now = new Date();
    const periodStart = new Date(now);
    periodStart.setDate(now.getDate() - 7);

    const db = getDb();

    const gaps = await db
      .select({ status: gap.status })
      .from(gap)
      .where(and(eq(gap.workspaceId, workspaceId), gte(gap.createdAt, periodStart)));

    const questions = await db
      .select({ text: question.text })
      .from(question)
      .where(and(eq(question.workspaceId, workspaceId), gte(question.askedAt, periodStart)));

    const newDocs = await db
      .select({ status: source.status })
      .from(source)
      .where(and(
        eq(source.workspaceId, workspaceId),
        eq(source.status, "ready"),
        gte(source.addedAt, periodStart)
      ));

    const summary = summarizeWeeklyBrief(gaps, questions.map((row) => row.text), newDocs);

    return NextResponse.json({
      periodStart: periodStart.toISOString(),
      periodEnd: now.toISOString(),
      ...summary,
    });
  } catch (err) {
    console.error("Brief API failed:", err);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
