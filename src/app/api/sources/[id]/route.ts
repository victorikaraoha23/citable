import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, source, chunk } from "@/lib/db";
import { getSourceBucket } from "@/lib/storage/blob";
import { hasWorkspaceAccess } from "@/lib/security/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  if (!UUID.test(id)) {
    return NextResponse.json({ error: { message: "Source not found." } }, { status: 404 });
  }

  const workspaceId = new URL(req.url).searchParams.get("workspaceId")
    || req.headers.get("x-citable-workspace");
  if (!workspaceId || !(await hasWorkspaceAccess(req, workspaceId))) {
    return NextResponse.json({ error: { message: "Workspace access denied." } }, { status: 403 });
  }

  const db = getDb();
  const removed = await db.transaction(async (tx) => {
    const [record] = await tx.select({
      id: source.id,
      storageKey: source.storageKey,
    }).from(source)
      .where(and(eq(source.id, id), eq(source.workspaceId, workspaceId)))
      .limit(1)
      .for("update");

    if (!record) return null;

    // Chunks do not currently have an ON DELETE CASCADE constraint.
    // Remove them in the same transaction so retrieval cannot use stale vectors.
    await tx.delete(chunk).where(eq(chunk.sourceId, record.id));
    // source_section and processing_job are configured to cascade from source.
    await tx.delete(source).where(and(eq(source.id, record.id), eq(source.workspaceId, workspaceId)));
    return { storageKey: record.storageKey };
  });

  if (!removed) {
    return NextResponse.json({ error: { message: "Source not found." } }, { status: 404 });
  }

  let storageCleanupPending = false;
  if (removed.storageKey) {
    try {
      await getSourceBucket().del(removed.storageKey);
    } catch (error) {
      // The database row is already gone; report the orphaned object for follow-up cleanup.
      storageCleanupPending = true;
      console.error("Source removed but its stored file could not be deleted:", {
        sourceId: id,
        storageKey: removed.storageKey,
        error,
      });
    }
  }

  return NextResponse.json({ ok: true, storageCleanupPending });
}
