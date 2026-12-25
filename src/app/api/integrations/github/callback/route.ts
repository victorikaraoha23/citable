import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getCurrentUser, hasWorkspaceAccess } from "@/lib/security/auth";
import { getDb, githubInstallation } from "@/lib/db";
import { verifyInstallState } from "@/lib/integrations/github/app-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type InstallationResponse = { id: number; account: { login: string; type: string } | null };

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const installationId = url.searchParams.get("installation_id") || "";
  const state = url.searchParams.get("state") || "";
  const workspaceId = verifyInstallState(state, req.headers.get("cookie")?.split("; ").find(item => item.startsWith("citable_github_install="))?.split("=").slice(1).join("="));
  const redirect = (path: string) => {
    const result = NextResponse.redirect(new URL(path, url.origin));
    result.cookies.delete("citable_github_install");
    return result;
  };
  if (!workspaceId || !/^\d{1,20}$/.test(installationId)) {
    return redirect("/dashboard?integration=github_error");
  }
  const user = await getCurrentUser();
  if (!user || !(await hasWorkspaceAccess(req, workspaceId))) {
    return redirect("/sign-in");
  }
  try {
    const { createAppJwt } = await import("@/lib/integrations/github/app-auth");
    const apiResponse = await fetch(`https://api.github.com/app/installations/${installationId}`, {
      headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${createAppJwt()}`, "X-GitHub-Api-Version": "2022-11-28" },
      cache: "no-store",
    });
    if (!apiResponse.ok) throw new Error("GitHub installation could not be verified.");
    const installation = await apiResponse.json() as InstallationResponse;
    if (String(installation.id) !== installationId || !installation.account?.login || !installation.account.type) throw new Error("Invalid GitHub installation response.");
    await getDb().insert(githubInstallation).values({
      workspaceId, installationId, accountLogin: installation.account.login, accountType: installation.account.type,
    }).onConflictDoUpdate({
      target: githubInstallation.workspaceId,
      set: { installationId, accountLogin: installation.account.login, accountType: installation.account.type, updatedAt: new Date() },
    });
    return redirect("/dashboard?integration=github");
  } catch (error) {
    console.error("GitHub installation callback failed:", error);
    return redirect("/dashboard?integration=github_error");
  }
}
