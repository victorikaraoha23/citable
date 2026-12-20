import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, source, chunk } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(req: Request, { params }: { params: { id: string } }): Promise<Response> {
  try {
    const body = await req.json().catch(() => ({}));
    const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
    const sourceId = params.id;
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidPattern.test(workspaceId) || !uuidPattern.test(sourceId)) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "A valid workspace and source ID are required." } }, { status: 400 });
    }

    const db = getDb();
    const [existing] = await db.select({ id: source.id, status: source.status })
      .from(source)
      .where(and(eq(source.id, sourceId), eq(source.workspaceId, workspaceId)))
      .limit(1);

    if (!existing) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Source not found." } }, { status: 404 });
    if (existing.status === "processing") {
      return NextResponse.json({ error: { code: "SOURCE_PROCESSING", message: "Wait for this source to finish importing before deleting it." } }, { status: 409 });
    }

    await db.transaction(async (tx) => {
      await tx.delete(chunk).where(eq(chunk.sourceId, sourceId));
      await tx.delete(source).where(and(eq(source.id, sourceId), eq(source.workspaceId, workspaceId)));
    });

    return NextResponse.json({ deleted: true, sourceId });
  } catch (error) {
    console.error("Source deletion failed:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not delete this source." } }, { status: 500 });
  }
}
