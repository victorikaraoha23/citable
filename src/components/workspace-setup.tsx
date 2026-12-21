"use client";
import { useEffect, useState, type Dispatch } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getStoredWorkspace } from "@/lib/workspace-client";

type Workspace = { id: string; name: string };

export function WorkspaceSetup({ onWorkspaceChange }: { onWorkspaceChange?: Dispatch<string> }) {
  const [name, setName] = useState("My workspace");
  const [workspaceId, setWorkspaceId] = useState("");
  const [workspaceName, setWorkspaceName] = useState("Your workspace");
  const [ownedWorkspaces, setOwnedWorkspaces] = useState<Workspace[]>([]);
  const [existingId, setExistingId] = useState("");
  const [existingKey, setExistingKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState("");
  const [claimError, setClaimError] = useState("");
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    const stored = getStoredWorkspace();
    if (stored) {
      setWorkspaceId(stored.id);
      setWorkspaceName(stored.name);
      onWorkspaceChange?.(stored.id);
    }
    fetch("/api/workspaces").then(async response => {
      if (!response.ok) throw new Error("Could not load your workspaces");
      return response.json();
    }).then(data => {
      if (cancelled) return;
      const workspaces = (data.workspaces || []) as Workspace[];
      setOwnedWorkspaces(workspaces);
      if (workspaces.length && !stored) selectWorkspace(workspaces[0]);
      if (stored && !workspaces.some(item => item.id === stored.id)) {
        localStorage.removeItem("citable_workspace");
        localStorage.removeItem("citable_workspace_name");
        setWorkspaceId("");
        onWorkspaceChange?.("");
      }
    }).catch(() => {
      if (!cancelled && !stored) onWorkspaceChange?.("");
    });
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function selectWorkspace(value: Workspace) {
    localStorage.setItem("citable_workspace", value.id);
    localStorage.setItem("citable_workspace_name", value.name);
    setWorkspaceId(value.id);
    setWorkspaceName(value.name);
    onWorkspaceChange?.(value.id);
    window.dispatchEvent(new Event("citable-workspace-change"));
    router.refresh();
  }

  async function createWorkspace(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || loading) return;
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/workspaces", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Could not create workspace");
      setOwnedWorkspaces(current => current.some(item => item.id === data.workspace.id) ? current : [...current, data.workspace]);
      selectWorkspace(data.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally { setLoading(false); }
  }

  async function claimExisting(event: React.FormEvent) {
    event.preventDefault();
    if (!existingId.trim() || !existingKey.trim() || claiming) return;
    setClaiming(true); setClaimError("");
    try {
      const response = await fetch("/api/workspaces/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspaceId: existingId.trim(), accessKey: existingKey.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Could not claim workspace");
      setExistingKey("");
      setOwnedWorkspaces(current => current.some(item => item.id === data.workspace.id) ? current : [...current, data.workspace]);
      selectWorkspace(data.workspace);
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : "Could not claim this workspace.");
    } finally { setClaiming(false); }
  }

  if (workspaceId) return <section className="surface space-y-4 p-5 sm:p-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf2ec] text-sm font-bold text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">✓</span><div className="min-w-0"><p className="text-sm font-semibold">{workspaceName}</p><p className="mt-1 text-xs text-muted-foreground">Owned by your account · protected by your WorkOS session</p></div></div>
      <div className="flex items-center gap-2"><select aria-label="Switch workspace" value={workspaceId} onChange={event => { const selected = ownedWorkspaces.find(item => item.id === event.target.value); if (selected) selectWorkspace(selected); }} className="max-w-[190px] rounded-lg border border-border bg-background px-2 py-2 text-xs">{ownedWorkspaces.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
    </div>
    <div className="rounded-xl border border-border bg-muted/30 p-3"><p className="eyebrow">WORKSPACE ID</p><code className="mt-1 block break-all text-[11px] text-muted-foreground">{workspaceId}</code></div>
  </section>;

  return <section className="surface relative overflow-hidden p-5 sm:p-7">
    <div className="relative flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf2ec] text-lg text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">＋</span><div><p className="eyebrow">START HERE · YOUR ACCOUNT</p><h2 className="mt-1 text-lg font-semibold tracking-[-.035em]">Create your workspace</h2><p className="mt-1 max-w-xl text-xs leading-5 text-muted-foreground">Your workspace belongs to your account and is available whenever you sign in.</p></div></div>
    <form onSubmit={createWorkspace} className="relative mt-5 flex flex-col gap-2 sm:flex-row"><Input className="field flex-1" value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Acme Support" maxLength={80} required aria-label="Workspace name"/><Button className="rounded-lg px-5" disabled={loading || !name.trim()}>{loading ? "Creating workspace…" : "Create workspace →"}</Button></form>
    {error && <p role="alert" className="mt-3 text-xs text-rose-600">{error}</p>}
    <div className="relative mt-6 border-t border-border pt-5"><details><summary className="cursor-pointer text-xs font-semibold text-[#286141] marker:text-[#286141] dark:text-[#b9dfc5]">Have an existing Citable workspace? Claim it</summary>
      <form onSubmit={claimExisting} className="mt-4 space-y-3"><p className="text-xs leading-5 text-muted-foreground">Enter its workspace ID and original access key. This securely transfers ownership to your signed-in account. A workspace already owned by another account cannot be claimed. Older workspaces created before access keys were introduced need a verified manual migration instead.</p>
        <div><label htmlFor="existing-workspace-id" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">WORKSPACE ID</label><Input id="existing-workspace-id" className="field" value={existingId} onChange={event => setExistingId(event.target.value)} placeholder="Paste your workspace ID" autoComplete="off" required/></div>
        <div><label htmlFor="existing-workspace-key" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">EXISTING ACCESS KEY</label><Input id="existing-workspace-key" className="field" type="password" value={existingKey} onChange={event => setExistingKey(event.target.value)} placeholder="Paste the key saved when it was created" autoComplete="off" required/></div>
        {claimError && <p role="alert" className="text-xs text-rose-600">{claimError}</p>}
        <Button variant="outline" disabled={claiming || !existingId.trim() || !existingKey.trim()}>{claiming ? "Verifying ownership…" : "Claim existing workspace"}</Button>
      </form></details></div>
  </section>;
}
