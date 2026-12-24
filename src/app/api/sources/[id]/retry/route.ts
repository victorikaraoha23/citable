import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb, source, processingJob } from "@/lib/db";
import { hasWorkspaceAccess } from "@/lib/security/auth";
import { enqueueIngestion } from "@/lib/queue/qstash";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: { message: "Source not found." } }, { status: 404 });
  }
  const workspaceId = new URL(req.url).searchParams.get("workspaceId") || req.headers.get("x-citable-workspace");
  if (!workspaceId || !(await hasWorkspaceAccess(req, workspaceId))) {
    return NextResponse.json({ error: { message: "Workspace access denied." } }, { status: 403 });
  }

  const db = getDb();
  const result = await db.transaction(async (tx) => {
    const [record] = await tx.select({ id: source.id, status: source.status })
      .from(source).where(and(eq(source.id, id), eq(source.workspaceId, workspaceId))).limit(1).for("update");
    if (!record) return { error: "not_found" as const };
    if (record.status !== "failed") return { error: "not_failed" as const };
    const [job] = await tx.select().from(processingJob)
      .where(eq(processingJob.sourceId, id)).orderBy(desc(processingJob.createdAt)).limit(1).for("update");
    if (!job) return { error: "no_job" as const };
    await tx.update(processingJob).set({ status: "queued", attemptCount: 0, lockedAt: null, lastError: null, updatedAt: new Date() }).where(eq(processingJob.id, job.id));
    await tx.update(source).set({ status: "queued", errorCode: null, errorMessage: null }).where(eq(source.id, id));
    return { jobId: job.id };
  });

  if ("error" in result) {
    const status = result.error === "not_found" ? 404 : result.error === "not_failed" ? 409 : 500;
    const message = result.error === "not_found" ? "Source not found." : result.error === "not_failed" ? "This source is not in a failed state." : "No processing job exists for this source.";
    return NextResponse.json({ error: { message } }, { status });
  }

  try {
    await enqueueIngestion(result.jobId, { deduplicationId: `citable-ingest-retry-${result.jobId}-${Date.now()}` });
    return NextResponse.json({ ok: true, status: "queued" }, { status: 202 });
  } catch (error) {
    console.error("Could not enqueue source retry:", error);
    await db.transaction(async (tx) => {
      await tx.update(processingJob).set({ status: "failed", lastError: "Retry could not be queued.", updatedAt: new Date() }).where(eq(processingJob.id, result.jobId));
      await tx.update(source).set({ status: "failed", errorCode: "RETRY_QUEUE_FAILED", errorMessage: "Citable could not schedule a retry. Please try again later." }).where(eq(source.id, id));
    });
    return NextResponse.json({ error: { message: "Citable could not schedule a retry. Please try again later." } }, { status: 503 });
  }
}
