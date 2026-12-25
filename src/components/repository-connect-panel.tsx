"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { WorkspaceSetup } from "@/components/workspace-setup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Repository = {
  id: number;
  fullName: string;
  private: boolean;
  defaultBranch: string;
  url: string;
  description: string | null;
  selected: boolean;
};
type RepoResponse = { connected?: boolean; account?: string; repositories?: Repository[]; error?: { message?: string } };

export default function RepositoryConnectPanel() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [data, setData] = useState<RepoResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async (id: string) => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/integrations/github/repositories?workspaceId=" + encodeURIComponent(id), { cache: "no-store" });
      const payload = await response.json().catch(() => ({})) as RepoResponse;
      if (!response.ok) throw new Error(payload.error?.message || "Could not load GitHub repositories.");
      setData(payload);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Could not load GitHub repositories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (workspaceId) void load(workspaceId); else setData(null); }, [workspaceId, load]);

  const filtered = useMemo(() => (data?.repositories || []).filter(repo => {
    const term = search.trim().toLowerCase();
    return !term || repo.fullName.toLowerCase().includes(term) || (repo.description || "").toLowerCase().includes(term);
  }), [data, search]);

  async function selectRepository(repo: Repository) {
    if (!workspaceId || saving) return;
    setSaving(repo.fullName);
    setError("");
    try {
      const response = await fetch("/api/integrations/github/repositories", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ workspaceId, repositoryFullName: repo.fullName }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error?.message || "Could not connect this repository.");
      await load(workspaceId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect this repository.");
    } finally {
      setSaving("");
    }
  }

  return <div className="space-y-5">
    <WorkspaceSetup onWorkspaceChange={setWorkspaceId} />
    {workspaceId && <section className="surface space-y-5 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">GITHUB CONNECTION</p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight">{data?.connected ? "GitHub is connected" : "Connect your GitHub account"}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{data?.connected ? "Installed for " + data.account + ". Choose a repository to analyze. Citable only requests read access." : "Install Citable’s GitHub App and choose which repositories it can read. You can limit access to one repository."}</p>
        </div>
        <a href={"/api/integrations/github/install?workspaceId=" + encodeURIComponent(workspaceId)} className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[#173c2c] px-4 text-xs font-semibold text-white transition hover:bg-[#24543b]">{data?.connected ? "Manage GitHub access ↗" : "Connect GitHub ↗"}</a>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Checking GitHub connection…</p>}
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300">{error}</div>}

      {data?.connected && <>
        <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-sm font-semibold">Available repositories</p><p className="mt-1 text-xs text-muted-foreground">Only repositories granted to this GitHub App installation appear here.</p></div>
          <Input aria-label="Search repositories" className="field w-full sm:max-w-xs" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search repositories…" />
        </div>
        <div className="divide-y divide-border rounded-xl border border-border">
          {filtered.length === 0 && <p className="p-5 text-sm text-muted-foreground">No matching repositories. Check the GitHub App’s repository access.</p>}
          {filtered.map(repo => <div key={repo.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><a href={repo.url} target="_blank" rel="noreferrer" className="truncate text-sm font-semibold hover:underline">{repo.fullName}</a><span className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">{repo.private ? "Private" : "Public"}</span>{repo.selected && <span className="rounded-full bg-[#eaf2ec] px-2 py-0.5 text-[10px] font-semibold text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">Connected</span>}</div>
              <p className="mt-1 truncate text-xs text-muted-foreground">{repo.description || "No repository description"} · default branch: {repo.defaultBranch}</p>
            </div>
            <Button size="sm" variant={repo.selected ? "outline" : "default"} disabled={repo.selected || Boolean(saving)} onClick={() => void selectRepository(repo)}>{saving === repo.fullName ? "Connecting…" : repo.selected ? "Connected" : "Connect repository"}</Button>
          </div>)}
        </div>
      </>}
      <p className="text-[11px] leading-5 text-muted-foreground">Security: Citable uses short-lived GitHub installation tokens, does not store those tokens, and does not modify repository contents. Repository analysis is the next step after connection.</p>
    </section>}
  </div>;
}
