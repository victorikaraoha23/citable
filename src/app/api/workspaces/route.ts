import { readJsonBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getDb, workspace } from "@/lib/db";
import { randomBytes } from "node:crypto";
import { hashWorkspaceKey } from "@/lib/security/workspace-access";

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await readJsonBody(req, 8_000);
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
    if (!name) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Workspace name is required" } }, { status: 400 });
    }
    const accessKey = randomBytes(32).toString("base64url");
    const [created] = await getDb().insert(workspace).values({ name, accessKeyHash: hashWorkspaceKey(accessKey) }).returning({ id: workspace.id, name: workspace.name });
    // The raw key is returned exactly once. Only its SHA-256 hash is stored.
    return NextResponse.json({ workspace: created, accessKey }, { status: 201 });
  } catch (error) {
    if (isRequestBodyTooLarge(error)) return NextResponse.json({ error: { code: "REQUEST_TOO_LARGE", message: "Request body is too large." } }, { status: 413 });
    if (isRequestBodyInvalid(error)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be a valid JSON object." } }, { status: 400 });
    console.error("Workspace creation failed:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not create workspace" } }, { status: 500 });
  }
}
