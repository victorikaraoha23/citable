import { readJsonBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
import { hasWorkspaceAccess } from "@/lib/security/workspace-access";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, draft, gap } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const { id } = await context.params;
    const body = await readJsonBody(req, 20_000);
    const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const content = typeof body.body === "string" ? body.body.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    if (!workspaceId || !title || !content || title.length > 180 || content.length > 12000 || notes.length > 3000) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "A title and answer are required. Check the field lengths." } }, { status: 400 });
    }

    if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    const db = getDb();
    const [row] = await db.select({ draftRow: draft, gapRow: gap })
      .from(draft).innerJoin(gap, eq(gap.id, draft.gapId))
      .where(and(eq(draft.id, id), eq(gap.workspaceId, workspaceId)));
    if (!row || row.draftRow.approvedAt || row.gapRow.status === "closed") {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Editable draft not found" } }, { status: 404 });
    }

    const text = JSON.stringify({ format: "citable-draft-v1", title, body: content, notes });
    await db.update(draft).set({ text }).where(eq(draft.id, id));
    return NextResponse.json({ draft: { id: id, title, body: content, notes } });
  } catch (err) {
    if (isRequestBodyTooLarge(err)) return NextResponse.json({ error: { code: "REQUEST_TOO_LARGE", message: "Request body is too large." } }, { status: 413 });
    if (isRequestBodyInvalid(err)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be a valid JSON object." } }, { status: 400 });
    console.error("Draft update failed:", err);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not save draft changes" } }, { status: 500 });
  }
}
