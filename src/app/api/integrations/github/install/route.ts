import { NextResponse } from "next/server";
import { hasWorkspaceAccess } from "@/lib/security/auth";
import { createInstallState } from "@/lib/integrations/github/app-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const workspaceId = url.searchParams.get("workspaceId") || "";
  if (!(await hasWorkspaceAccess(req, workspaceId))) {
    return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
  }
  const slug = process.env.GITHUB_APP_SLUG;
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    return NextResponse.json({ error: { code: "INTEGRATION_NOT_CONFIGURED", message: "GitHub integration is not configured yet." } }, { status: 503 });
  }
  try {
    const { state, cookie } = createInstallState(workspaceId);
    const response = NextResponse.redirect(`https://github.com/apps/${slug}/installations/new?state=${encodeURIComponent(state)}`);
    response.cookies.set("citable_github_install", cookie, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/integrations/github/callback", maxAge: 600,
    });
    return response;
  } catch {
    return NextResponse.json({ error: { code: "INTEGRATION_NOT_CONFIGURED", message: "GitHub integration is not configured yet." } }, { status: 503 });
  }
}
