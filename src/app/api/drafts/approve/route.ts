export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth/token";
import { getDb, draft, gap, source, chunk } from "@/lib/db";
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

    const { draftId } = await req.json();
    if (!draftId) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "draftId is required" } },
        { status: 400 }
      );
    }

    const db = getDb();

    const [existingDraft] = await db
      .select()
      .from(draft)
      .where(eq(draft.id, draftId));

    if (!existingDraft) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Draft not found" } },
        { status: 404 }
      );
    }

    const [gapRow] = await db
      .select()
      .from(gap)
      .where(eq(gap.id, existingDraft.gapId));

    if (!gapRow) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Gap not found" } },
        { status: 404 }
      );
    }

    const [newSource] = await db
      .insert(source)
      .values({
        workspaceId: gapRow.workspaceId,
        title: "Approved draft",
        kind: "draft",
        rawText: existingDraft.text,
        status: "ready",
      })
      .returning();

    const [newChunk] = await db
      .insert(chunk)
      .values({
        sourceId: newSource.id,
        ordinal: 0,
        text: existingDraft.text,
        embedding: null,
        anchor: `source-${newSource.id}`,
      })
      .returning();

    await db
      .update(gap)
      .set({ status: "closed" })
      .where(eq(gap.id, existingDraft.gapId));

    await db
      .update(draft)
      .set({ approvedAt: new Date() })
      .where(eq(draft.id, draftId));

    return NextResponse.json({
      source: { id: newSource.id, title: newSource.title },
      chunk: { id: newChunk.id, text: newChunk.text, sourceId: newChunk.sourceId },
      gap: { id: gapRow.id, status: "closed" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
