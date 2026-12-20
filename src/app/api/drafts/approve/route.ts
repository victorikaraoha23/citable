export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getDb, draft, gap, source, chunk } from "@/lib/db";
import { embedText } from "@/lib/embedding/embed";
import { eq, and } from "drizzle-orm";

export async function POST(req: Request): Promise<Response> {
  try {

    const { draftId, workspaceId } = await req.json();
    if (!draftId || !workspaceId) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "draftId and workspaceId are required" } },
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
      .where(and(eq(gap.id, existingDraft.gapId), eq(gap.workspaceId, workspaceId)));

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

    const embedding = await embedText(existingDraft.text);
    const [newChunk] = await db
      .insert(chunk)
      .values({
        sourceId: newSource.id,
        ordinal: 0,
        text: existingDraft.text,
        embedding: JSON.stringify(embedding),
        anchor: `source-${newSource.id}`,
      })
      .returning();

    await db
      .update(gap)
      .set({ status: "closed" })
      .where(and(eq(gap.id, existingDraft.gapId), eq(gap.workspaceId, workspaceId)));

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
    console.error("Draft approval API failed:", err);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
