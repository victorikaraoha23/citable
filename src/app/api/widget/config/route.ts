import { readJsonBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, workspace } from "@/lib/db";
import { hasWorkspaceAccess } from "@/lib/security/workspace-access";
import { normalizeOrigin } from "@/lib/widget/origins";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authorized(req: Request, workspaceId: string) {
  return workspaceId ? hasWorkspaceAccess(req, workspaceId) : false;
}

export async function GET(req: Request): Promise<Response> {
  try {
    const workspaceId = new URL(req.url).searchParams.get("workspaceId") || "";
    if (!workspaceId) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required." } }, { status: 400 });
    if (!(await authorized(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    const [record] = await getDb().select({ widgetKey: workspace.widgetKey, allowedOrigins: workspace.widgetAllowedOrigins })
      .from(workspace).where(eq(workspace.id, workspaceId)).limit(1);
    if (!record) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workspace not found." } }, { status: 404 });
    return NextResponse.json({ widgetKey: record.widgetKey, allowedOrigins: record.allowedOrigins || [] });
  } catch (error) {
    if (isRequestBodyTooLarge(error)) return NextResponse.json({ error: { code: "REQUEST_TOO_LARGE", message: "Request body is too large." } }, { status: 413 });
    if (isRequestBodyInvalid(error)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be a valid JSON object." } }, { status: 400 });
    console.error("Widget config read failed:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not load widget settings." } }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await readJsonBody(req, 16_000);
    const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
    if (!workspaceId) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required." } }, { status: 400 });
    if (!(await authorized(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    if (!Array.isArray(body.allowedOrigins) || body.allowedOrigins.length < 1 || body.allowedOrigins.length > 10) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Add between 1 and 10 website origins." } }, { status: 400 });
    }
    const origins = body.allowedOrigins.map((item: unknown) => typeof item === "string" ? normalizeOrigin(item.trim()) : null);
    if (origins.some((item: string | null) => !item) || new Set(origins).size !== origins.length) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Use unique website origins only, such as https://example.com. Do not include paths." } }, { status: 400 });
    }
    const [existing] = await getDb().select({ widgetKey: workspace.widgetKey }).from(workspace).where(eq(workspace.id, workspaceId)).limit(1);
    if (!existing) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workspace not found." } }, { status: 404 });
    const widgetKey = body.rotate === true || !existing.widgetKey ? randomBytes(24).toString("base64url") : existing.widgetKey;
    await getDb().update(workspace).set({ widgetKey, widgetAllowedOrigins: origins as string[] }).where(eq(workspace.id, workspaceId));
    return NextResponse.json({ widgetKey, allowedOrigins: origins });
  } catch (error) {
    console.error("Widget config save failed:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not save widget settings." } }, { status: 500 });
  }
}
