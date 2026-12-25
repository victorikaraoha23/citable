import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { readJsonBody, isRequestBodyTooLarge } from "@/lib/http/request-body";
import { getDb, connectedRepository, githubInstallation } from "@/lib/db";
import { hasWorkspaceAccess } from "@/lib/security/auth";
import { createInstallationToken } from "@/lib/integrations/github/app-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type GitHubRepo = { id: number; full_name: string; private: boolean; default_branch: string; html_url: string; description: string | null };
type InstallationRepos = { total_count: number; repositories: GitHubRepo[] };

async function listInstallationRepositories(installationId: string): Promise<GitHubRepo[]> {
  const token = await createInstallationToken(installationId);
  const repositories: GitHubRepo[] = [];
  for (let page = 1; page <= 10; page++) {
    const response = await fetch("https://api.github.com/installation/repositories?per_page=100&page=" + page, {
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token, "X-GitHub-Api-Version": "2022-11-28" },
      cache: "no-store",
    });
    if (!response.ok) throw new Error("GitHub repository request failed (" + response.status + ").");
    const result = await response.json() as InstallationRepos;
    repositories.push(...(result.repositories || []));
    if (repositories.length >= result.total_count || result.repositories.length < 100) break;
  }
  return repositories.slice(0, 1000);
}

export async function GET(req: Request): Promise<Response> {
  const workspaceId = new URL(req.url).searchParams.get("workspaceId") || "";
  if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
  try {
    const [installation] = await getDb().select().from(githubInstallation).where(eq(githubInstallation.workspaceId, workspaceId)).limit(1);
    if (!installation) return NextResponse.json({ connected: false, repositories: [] }, { headers: { "Cache-Control": "private, no-store" } });
    const repositories = await listInstallationRepositories(installation.installationId);
    const selectedRows = await getDb().select({ repositoryFullName: connectedRepository.repositoryFullName })
      .from(connectedRepository).where(eq(connectedRepository.workspaceId, workspaceId));
    const selectedNames = new Set(selectedRows.map(row => row.repositoryFullName.toLowerCase()));
    return NextResponse.json({
      connected: true, account: installation.accountLogin,
      repositories: repositories.map(repo => ({
        id: repo.id, fullName: repo.full_name, private: repo.private, defaultBranch: repo.default_branch,
        url: repo.html_url, description: repo.description, selected: selectedNames.has(repo.full_name.toLowerCase()),
      })),
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GitHub repository listing failed:", error);
    return NextResponse.json({ error: { code: "GITHUB_REPOSITORIES_UNAVAILABLE", message: "Could not load repositories from GitHub. Reconnect the GitHub App and try again." } }, { status: 502 });
  }
}

export async function POST(req: Request): Promise<Response> {
  let body: Record<string, unknown>;
  try { body = await readJsonBody(req, 8_000); }
  catch (error) {
    const tooLarge = isRequestBodyTooLarge(error);
    return NextResponse.json({ error: { code: tooLarge ? "REQUEST_TOO_LARGE" : "VALIDATION_ERROR", message: tooLarge ? "Request body is too large." : "Request body must be valid JSON." } }, { status: tooLarge ? 413 : 400 });
  }
  const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
  const repositoryFullName = typeof body.repositoryFullName === "string" ? body.repositoryFullName.trim() : "";
  if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
  if (!/^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/.test(repositoryFullName)) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Choose a valid owner/repository name." } }, { status: 400 });
  }
  try {
    const db = getDb();
    const [installation] = await db.select().from(githubInstallation).where(eq(githubInstallation.workspaceId, workspaceId)).limit(1);
    if (!installation) return NextResponse.json({ error: { code: "GITHUB_NOT_CONNECTED", message: "Connect GitHub before selecting a repository." } }, { status: 409 });
    const repos = await listInstallationRepositories(installation.installationId);
    const selected = repos.find(repo => repo.full_name.toLowerCase() === repositoryFullName.toLowerCase());
    if (!selected) return NextResponse.json({ error: { code: "REPOSITORY_NOT_ACCESSIBLE", message: "That repository is not available to this GitHub App installation." } }, { status: 403 });
    const [saved] = await db.insert(connectedRepository).values({
      workspaceId, provider: "github", repositoryFullName: selected.full_name,
      installationId: installation.installationId, defaultBranch: selected.default_branch || "main",
      status: "connected", permissions: { contents: "read", metadata: "read" },
    }).onConflictDoUpdate({
      target: [connectedRepository.workspaceId, connectedRepository.repositoryFullName],
      set: { installationId: installation.installationId, defaultBranch: selected.default_branch || "main", status: "connected", updatedAt: new Date() },
    }).returning({ id: connectedRepository.id, repositoryFullName: connectedRepository.repositoryFullName, defaultBranch: connectedRepository.defaultBranch });
    return NextResponse.json({ repository: saved }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GitHub repository selection failed:", error);
    return NextResponse.json({ error: { code: "GITHUB_REPOSITORY_SAVE_FAILED", message: "Could not connect that repository. Please try again." } }, { status: 502 });
  }
}
