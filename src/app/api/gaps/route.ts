export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth/token";
import { getDb, gap, question, draft } from "@/lib/db";
import { eq, desc } from "drizzle-orm";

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
      .where(eq(gap.status, "open"))
      .leftJoin(question, eq(gap.questionId, question.id))
      .leftJoin(draft, eq(draft.gapId, gap.id))
      .orderBy(desc(gap.createdAt));

    return NextResponse.json({ gaps: rows });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
