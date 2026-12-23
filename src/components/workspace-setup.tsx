"use client";

import { useCallback, useEffect, useState, useRef, type Dispatch, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getStoredWorkspace } from "@/lib/workspace-client";

type Workspace = { id: string; name: string };
type ApiError = { error?: { code?: string; message?: string } };

async function readResponse(response: Response): Promise<any> {
  return response.json().catch(() => ({}));
}

function messageForStatus(status: number, fallback: string, payload: ApiError): string {
  if (status === 401) return "Your session has expired. Sign in again, then return to your workspace.";
  if (status === 403) return payload.error?.message || "You do not have permission to do that.";
  if (status >= 500) return "Citable could not save your workspace. Please retry. If this keeps happening, contact support with the time of the failed attempt.";
  return payload.error?.message || fallback;
}

export function WorkspaceSetup({ onWorkspaceChange }: { onWorkspaceChange?: Dispatch<string> }) {
  const [name, setName] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [ownedWorkspaces, setOwnedWorkspaces] = useState<Workspace[]>([]);
  const [existingId, setExistingId] = useState("");
  const [existingKey, setExistingKey] = useState("");
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true);
  const [creating, setCreating] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState("");
  const [claimError, setClaimError] = useState("");
  const onWorkspaceChangeRef = useRef(onWorkspaceChange);
  onWorkspaceChangeRef.current = onWorkspaceChange;

  const selectWorkspace = useCallback((value: Workspace) => {
    localStorage.setItem("citable_workspace", value.id);
    localStorage.setItem("citable_workspace_name", value.name);
    setWorkspaceId(value.id);
    setWorkspaceName(value.name);
    onWorkspaceChangeRef.current?.(value.id);
    window.dispatchEvent(new Event("citable-workspace-change"));
  }, []);

  const loadWorkspaces = useCallback(async () => {
    setLoadingWorkspaces(true);
    setError("");
    try {
      const response = await fetch("/api/workspaces", { cache: "no-store", credentials: "same-origin" });
      const data = await readResponse(response);
      if (!response.ok) throw new Error(messageForStatus(response.status, "Could not load your workspaces.", data));
      const workspaces = (Array.isArray(data.workspaces) ? data.workspaces : []) as Workspace[];
      setOwnedWorkspaces(workspaces);
      const storedId = getStoredWorkspace()?.id;
      const selected = workspaces.find(item => item.id === storedId) || workspaces[0];
      if (selected) {
        selectWorkspace(selected);
      } else {
        localStorage.removeItem("citable_workspace");
        localStorage.removeItem("citable_workspace_name");
        setWorkspaceId("");
        setWorkspaceName("");
        onWorkspaceChangeRef.current?.("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your workspaces.");
    } finally {
      setLoadingWorkspaces(false);
    }
  }, [selectWorkspace]);

  useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);

  async function createWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName || creating || loadingWorkspaces) return;
    setCreating(true);
    setError("");
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name: cleanName }),
      });
      const data = await readResponse(response);
      if (!response.ok) throw new Error(messageForStatus(response.status, "Could not create your workspace.", data));
      if (!data.workspace?.id || !data.workspace?.name) throw new Error("Citable returned an incomplete workspace. Refresh the page and try again.");
      setOwnedWorkspaces(current => [...current.filter(item => item.id !== data.workspace.id), data.workspace]);
      selectWorkspace(data.workspace);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create your workspace. Please try again.");
    } finally {
      setCreating(false);
    }
  }

  async function claimExisting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!existingId.trim() || !existingKey.trim() || claiming) return;
    setClaiming(true);
    setClaimError("");
    try {
      const response = await fetch("/api/workspaces/claim", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ workspaceId: existingId.trim(), accessKey: existingKey.trim() }),
      });
      const data = await readResponse(response);
      if (!response.ok) throw new Error(messageForStatus(response.status, "Could not recover this workspace.", data));
      if (!data.workspace?.id || !data.workspace?.name) throw new Error("Citable returned an incomplete workspace. Refresh and try again.");
      setExistingKey("");
      setOwnedWorkspaces(current => [...current.filter(item => item.id !== data.workspace.id), data.workspace]);
      selectWorkspace(data.workspace);
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : "Could not recover this workspace.");
    } finally {
      setClaiming(false);
    }
  }

  if (loadingWorkspaces) {
    return <section aria-live="polite" className="surface flex items-center gap-3 p-5 sm:p-6">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#dce7dc] border-t-[#286141]" />
      <p className="text-sm text-muted-foreground">Loading your workspaces…</p>
    </section>;
  }

  if (error && !workspaceId) {
    const needsSignIn = error.includes("session has expired");
    return <section className="surface space-y-4 p-5 sm:p-6">
      <div><p className="eyebrow">WORKSPACE SETUP</p><h2 className="mt-1 text-lg font-semibold">We couldn’t load your account</h2><p role="alert" className="mt-2 text-sm leading-6 text-muted-foreground">{error}</p></div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void loadWorkspaces()} variant="outline">Try again</Button>
        {needsSignIn && <Link href="/sign-in" className="inline-flex h-10 items-center rounded-lg bg-[#173c2c] px-4 text-xs font-semibold text-white hover:bg-[#24543b]">Sign in</Link>}
      </div>
    </section>;
  }

  if (workspaceId) {
    return <section className="surface flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf2ec] text-sm font-bold text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">✓</span>
        <div className="min-w-0"><p className="text-sm font-semibold">{workspaceName}</p><p className="mt-1 text-xs text-muted-foreground">Your workspace is ready.</p></div>
      </div>
      {ownedWorkspaces.length > 1 && <label className="flex items-center gap-2 text-xs text-muted-foreground"><span>Switch workspace</span><select aria-label="Switch workspace" value={workspaceId} onChange={event => { const selected = ownedWorkspaces.find(item => item.id === event.target.value); if (selected) selectWorkspace(selected); }} className="max-w-[190px] rounded-lg border border-border bg-background px-2 py-2 text-xs text-foreground">{ownedWorkspaces.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
      <details className="text-xs sm:ml-3"><summary className="cursor-pointer font-semibold text-[#286141] dark:text-[#b9dfc5]">Recover another workspace</summary>
        <form onSubmit={claimExisting} className="mt-3 w-full space-y-2 sm:absolute sm:right-6 sm:z-20 sm:w-[320px] sm:rounded-xl sm:border sm:border-border sm:bg-background sm:p-4 sm:shadow-xl">
          <p className="text-[11px] leading-5 text-muted-foreground">Use the workspace ID and original access key if you need to transfer an older workspace to this account.</p>
          <Input aria-label="Existing workspace ID" className="field" value={existingId} onChange={event => setExistingId(event.target.value)} placeholder="Workspace ID" autoComplete="off" required />
          <Input aria-label="Existing workspace access key" className="field" type="password" value={existingKey} onChange={event => setExistingKey(event.target.value)} placeholder="Original access key" autoComplete="off" required />
          {claimError && <p role="alert" className="text-xs text-rose-600">{claimError}</p>}
          <Button type="submit" className="w-full" variant="outline" disabled={claiming}>{claiming ? "Checking…" : "Recover workspace"}</Button>
        </form>
      </details>
    </section>;
  }

  return <section className="surface relative overflow-hidden p-5 sm:p-7">
    <div className="relative max-w-2xl">
      <p className="eyebrow">ONE-TIME SETUP</p>
      <h2 className="mt-2 font-serif text-2xl tracking-[-.04em] sm:text-[30px]">Start with a workspace.</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Give your team’s knowledge a home. You can add documents and configure the assistant next.</p>
      <form onSubmit={createWorkspace} className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Input className="field flex-1" value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Acme Support" maxLength={80} required aria-label="Workspace name" />
        <Button type="submit" className="rounded-lg px-5" disabled={creating || !name.trim()}>{creating ? "Creating…" : "Create workspace"}</Button>
      </form>
      {error && <div role="alert" className="mt-3 flex flex-wrap items-center gap-2 text-xs text-rose-600"><span>{error}</span>{error.includes("session has expired") && <Link href="/sign-in" className="font-semibold underline underline-offset-2">Sign in again</Link>}</div>}
      <details className="mt-5 border-t border-border pt-4 text-xs">
        <summary className="cursor-pointer font-semibold text-[#286141] dark:text-[#b9dfc5]">Recover an existing workspace</summary>
        <form onSubmit={claimExisting} className="mt-3 max-w-md space-y-2">
          <p className="text-[11px] leading-5 text-muted-foreground">If you already have a workspace, enter its ID and original access key to claim it. Workspaces owned by another account cannot be transferred this way.</p>
          <Input aria-label="Existing workspace ID" className="field" value={existingId} onChange={event => setExistingId(event.target.value)} placeholder="Workspace ID" autoComplete="off" required />
          <Input aria-label="Existing workspace access key" className="field" type="password" value={existingKey} onChange={event => setExistingKey(event.target.value)} placeholder="Original access key" autoComplete="off" required />
          {claimError && <p role="alert" className="text-xs text-rose-600">{claimError}</p>}
          <Button type="submit" variant="outline" disabled={claiming}>{claiming ? "Checking…" : "Recover workspace"}</Button>
        </form>
      </details>
    </div>
  </section>;
}
