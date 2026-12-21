import { NextResponse } from "next/server";
import { readJsonBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
import { claimWorkspace, getCurrentUser } from "@/lib/security/auth";
import { getDb, workspace } from "@/lib/db";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in to claim a workspace." } }, { status: 401 });
    const body = await readJsonBody(req, 8_000);
    const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
    const accessKey = typeof body.accessKey === "string" ? body.accessKey : "";
    if (!workspaceId || !accessKey) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Workspace ID and its existing access key are required." } }, { status: 400 });
    const claimed = await claimWorkspace(workspaceId, accessKey, user.id);
    if (!claimed) return NextResponse.json({ error: { code: "CLAIM_DENIED", message: "The workspace details are invalid or it already belongs to another account." } }, { status: 403 });
    const [record] = await getDb().select({ id: workspace.id, name: workspace.name }).from(workspace).where(eq(workspace.id, workspaceId)).limit(1);
    return NextResponse.json({ workspace: record });
  } catch (error) {
    if (isRequestBodyTooLarge(error)) return NextResponse.json({ error: { code: "REQUEST_TOO_LARGE", message: "Request body is too large." } }, { status: 413 });
    if (isRequestBodyInvalid(error)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be valid JSON." } }, { status: 400 });
    console.error("Workspace claim failed:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not claim workspace." } }, { status: 500 });
  }
}
