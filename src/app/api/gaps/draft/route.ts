export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth/token";
import { generateDraft } from "@/lib/llm/draft";
import { getDb, gap, draft } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function POST(req: Request): Promise<Response> {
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

    const { gapId } = await req.json();
    if (!gapId) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "gapId is required" } },
        { status: 400 }
      );
    }

    const [existing] = await getDb()
      .select()
      .from(gap)
      .where(eq(gap.id, gapId));

    if (!existing) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Gap not found" } },
        { status: 404 }
      );
    }

    const result = await generateDraft(`Gap question: ${existing.reason}`, []);

    const [newDraft] = await getDb()
      .insert(draft)
      .values({
        gapId,
        text: result.body,
      })
      .returning();

    await getDb()
      .update(gap)
      .set({ status: "drafted" })
      .where(eq(gap.id, gapId));

    return NextResponse.json({
      draft: {
        id: newDraft.id,
        gapId: newDraft.gapId,
        text: newDraft.text,
        approvedAt: newDraft.approvedAt,
      },
      gap: {
        id: existing.id,
        status: "drafted",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
