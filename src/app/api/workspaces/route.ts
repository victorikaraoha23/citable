import { readJsonBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getDb, workspace } from "@/lib/db";
import { getCurrentUser } from "@/lib/security/auth";
import { eq } from "drizzle-orm";

export async function GET(): Promise<Response> {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in to view your workspaces." } }, { status: 401 });
    const rows = await getDb().select({ id: workspace.id, name: workspace.name, createdAt: workspace.createdAt })
      .from(workspace).where(eq(workspace.userId, user.id)).orderBy(workspace.createdAt);
    return NextResponse.json({ workspaces: rows }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Workspace listing failed:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not load your workspaces." } }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in to create a workspace." } }, { status: 401 });
    const body = await readJsonBody(req, 8_000);
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
    if (!name) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Enter a workspace name." } }, { status: 400 });
    const [created] = await getDb().insert(workspace).values({ name, userId: user.id })
      .returning({ id: workspace.id, name: workspace.name });
    if (!created) throw new Error("Workspace insert returned no row");
    return NextResponse.json({ workspace: created }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (isRequestBodyTooLarge(error)) return NextResponse.json({ error: { code: "REQUEST_TOO_LARGE", message: "Request body is too large." } }, { status: 413 });
    if (isRequestBodyInvalid(error)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be a valid JSON object." } }, { status: 400 });
    console.error("Workspace creation failed:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not create your workspace. Please try again." } }, { status: 500 });
  }
}
