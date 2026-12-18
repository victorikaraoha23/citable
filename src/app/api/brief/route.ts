export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth/token";
import { getDb, gap, source } from "@/lib/db";
import { eq, count, gte, and } from "drizzle-orm";

export async function GET(req: Request): Promise<Response> {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Missing or invalid token" } },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    await verifyToken(token);

    const url = new URL(req.url);
    const workspaceId = url.searchParams.get("workspaceId");
    if (!workspaceId) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } },
        { status: 400 }
      );
    }

    const now = new Date();
    const periodStart = new Date(now);
    periodStart.setDate(now.getDate() - 7);

    const db = getDb();

    const gaps = await db
      .select()
      .from(gap)
      .where(
        and(
          eq(gap.workspaceId, workspaceId),
          gte(gap.createdAt, periodStart)
        )
      );

    const gapsOpened = gaps.filter((g) => g.status === "open").length;
    const gapsClosed = gaps.filter((g) => g.status === "closed").length;

    const questionCounts: Record<string, number> = {};
    for (const g of gaps) {
      const q = (g as any).questionText;
      if (q) {
        questionCounts[q] = (questionCounts[q] || 0) + 1;
      }
    }
    const topQuestions = Object.entries(questionCounts)
      .map(([question, count]) => ({ question, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const newDocs = await db
      .select({ count: count() })
      .from(source)
      .where(
        and(
          eq(source.workspaceId, workspaceId),
          gte(source.addedAt, periodStart)
        )
      );

    return NextResponse.json({
      periodStart: periodStart.toISOString(),
      periodEnd: now.toISOString(),
      gapsOpened,
      gapsClosed,
      topQuestions,
      newDocs: newDocs[0]?.count ?? 0,
    });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
