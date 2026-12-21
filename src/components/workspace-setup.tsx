"use client";
import { useEffect, useState, type Dispatch } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getStoredWorkspace } from "@/lib/workspace-client";

export function WorkspaceSetup({ onWorkspaceChange }: { onWorkspaceChange?: Dispatch<string> }) {
  const [name, setName] = useState("My workspace");
  const [workspaceId, setWorkspaceId] = useState("");
  const [workspaceName, setWorkspaceName] = useState("Your workspace");
  const [newAccessKey, setNewAccessKey] = useState("");
  const [existingId, setExistingId] = useState("");
  const [existingKey, setExistingKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");
  const [connectError, setConnectError] = useState("");
  const [copied, setCopied] = useState("");
  const router = useRouter();

  useEffect(() => {
    const stored = getStoredWorkspace();
    if (stored) {
      setWorkspaceId(stored.id);
      setWorkspaceName(stored.name);
      onWorkspaceChange?.(stored.id);
    } else {
      onWorkspaceChange?.("");
    }
  }, [onWorkspaceChange]);

  function notifyWorkspaceChange() {
    window.dispatchEvent(new Event("citable-workspace-change"));
  }

  async function copyValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
    } catch {
      setCopied(`Select and copy the ${label.toLowerCase()} manually.`);
    }
  }

  async function createWorkspace(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Could not create workspace");
      localStorage.setItem("citable_workspace", data.workspace.id);
      localStorage.setItem("citable_workspace_key", data.accessKey);
      localStorage.setItem("citable_workspace_name", data.workspace.name);
      setWorkspaceId(data.workspace.id);
      setWorkspaceName(data.workspace.name);
      setNewAccessKey(data.accessKey);
      setCopied("");
      onWorkspaceChange?.(data.workspace.id);
      notifyWorkspaceChange();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function connectWorkspace(event: React.FormEvent) {
    event.preventDefault();
    const id = existingId.trim();
    const key = existingKey.trim();
    if (!id || !key || connecting) return;
    setConnecting(true);
    setConnectError("");
    try {
      const response = await fetch(`/api/sources?workspaceId=${encodeURIComponent(id)}`, { headers: { "x-workspace-key": key } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Workspace ID or access key is incorrect.");
      localStorage.setItem("citable_workspace", id);
      localStorage.setItem("citable_workspace_key", key);
      localStorage.setItem("citable_workspace_name", "Connected workspace");
      setWorkspaceId(id);
      setWorkspaceName("Connected workspace");
      setExistingKey("");
      setNewAccessKey("");
      onWorkspaceChange?.(id);
      notifyWorkspaceChange();
      router.refresh();
    } catch (err) {
      setConnectError(err instanceof Error ? err.message : "Could not connect this workspace.");
    } finally {
      setConnecting(false);
    }
  }

  function forgetThisBrowser() {
    if (!window.confirm("This removes this browser's access key. The workspace and its documents will remain in the database. You will need the workspace ID and original access key to reconnect. Continue?")) return;
    localStorage.removeItem("citable_workspace");
    localStorage.removeItem("citable_workspace_key");
    localStorage.removeItem("citable_workspace_name");
    setWorkspaceId("");
    setWorkspaceName("Your workspace");
    setNewAccessKey("");
    setCopied("");
    onWorkspaceChange?.("");
    notifyWorkspaceChange();
  }

  if (workspaceId) return (
    <section className="surface space-y-4 p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf2ec] text-sm font-bold text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">✓</span>
          <div className="min-w-0"><p className="text-sm font-semibold">{workspaceName}</p><p className="mt-1 text-xs text-muted-foreground">Connected in this browser · access key protected</p></div>
        </div>
        <Button variant="outline" size="sm" className="rounded-lg" onClick={forgetThisBrowser}>Disconnect workspace</Button>
      </div>
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0"><p className="eyebrow">WORKSPACE ID</p><code className="mt-1 block break-all text-[11px] text-muted-foreground">{workspaceId}</code></div>
        <Button variant="outline" size="sm" onClick={() => void copyValue(workspaceId, "Workspace ID")}>Copy ID</Button>
      </div>
      {copied === "Workspace ID" && <p role="status" className="text-[10px] text-[#286141] dark:text-[#b9dfc5]">Workspace ID copied.</p>}
      {newAccessKey && <div className="rounded-xl border border-[#d9e7d9] bg-[#f3f8f2] p-4 dark:border-[#31533d] dark:bg-[#1c3023]">
        <div className="flex items-start gap-2"><span className="text-[#286141] dark:text-[#b9dfc5]">!</span><div><p className="text-xs font-semibold text-[#245b39] dark:text-[#c7e8d0]">Save your workspace access key now</p><p className="mt-1 text-[11px] leading-5 text-[#5d725f] dark:text-[#b7c9bb]">This key is shown only after creation. You need both the workspace ID and this key to reconnect from another browser. We cannot recover the key for you.</p></div></div>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input readOnly aria-label="New workspace access key" value={newAccessKey} onFocus={event => event.currentTarget.select()} className="min-w-0 flex-1 rounded-lg border border-[#d3e0d3] bg-white px-3 py-2 font-mono text-[10px] text-[#263b2e] dark:border-white/10 dark:bg-[#111714] dark:text-[#dce7df]"/><Button size="sm" onClick={() => void copyValue(newAccessKey, "Access key")}>Copy access key</Button></div>
        {copied === "Access key" && <p role="status" className="mt-2 text-[10px] text-[#286141] dark:text-[#b9dfc5]">Access key copied.</p>}
        {copied.startsWith("Select and copy") && <p role="status" className="mt-2 text-[10px] text-[#286141] dark:text-[#b9dfc5]">{copied}</p>}
      </div>}
    </section>
  );

  return (
    <section className="surface relative overflow-hidden p-5 sm:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-20 h-52 w-52 rounded-full border border-[#dce8df] dark:border-white/10" />
      <div className="relative flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf2ec] text-lg text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">＋</span>
        <div><p className="eyebrow">START HERE · NO ACCOUNT REQUIRED</p><h2 className="mt-1 text-lg font-semibold tracking-[-.035em]">Create your workspace</h2><p className="mt-1 max-w-xl text-xs leading-5 text-muted-foreground">Create a workspace protected by a unique access key. Your key is stored in this browser and shown once so you can save it for recovery.</p></div>
      </div>
      <form onSubmit={createWorkspace} className="relative mt-5 flex flex-col gap-2 sm:flex-row">
        <Input className="field flex-1" value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Acme Support" maxLength={80} required aria-label="Workspace name" />
        <Button className="rounded-lg px-5" disabled={loading || !name.trim()}>{loading ? "Creating workspace…" : "Create workspace →"}</Button>
      </form>
      {error && <p role="alert" className="mt-3 text-xs text-rose-600">{error}</p>}
      <div className="relative mt-6 border-t border-border pt-5">
        <details>
          <summary className="cursor-pointer text-xs font-semibold text-[#286141] marker:text-[#286141] dark:text-[#b9dfc5]">Already have a workspace? Connect it here</summary>
          <form onSubmit={connectWorkspace} className="mt-4 space-y-3">
            <div><label htmlFor="existing-workspace-id" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">WORKSPACE ID</label><Input id="existing-workspace-id" className="field" value={existingId} onChange={event => setExistingId(event.target.value)} placeholder="Paste your workspace ID" autoComplete="off" required /></div>
            <div><label htmlFor="existing-workspace-key" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">WORKSPACE ACCESS KEY</label><Input id="existing-workspace-key" className="field" type="password" value={existingKey} onChange={event => setExistingKey(event.target.value)} placeholder="Paste your saved access key" autoComplete="off" required /></div>
            {connectError && <p role="alert" className="text-xs text-rose-600">{connectError}</p>}
            <Button variant="outline" disabled={connecting || !existingId.trim() || !existingKey.trim()}>{connecting ? "Checking access…" : "Connect workspace"}</Button>
          </form>
        </details>
      </div>
      <p className="relative mt-4 text-[11px] leading-5 text-muted-foreground">There is no account login or password reset. Save your workspace ID and access key somewhere secure before clearing browser data.</p>
    </section>
  );
}
