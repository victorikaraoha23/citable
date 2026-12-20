"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

export function WorkspaceSetup() {
  const [name, setName] = useState("My workspace");
  const [workspaceId, setWorkspaceId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  useEffect(() => setWorkspaceId(localStorage.getItem("citable_workspace") || ""), []);

  async function createWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/workspaces", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Could not create workspace");
      localStorage.setItem("citable_workspace", data.workspace.id);
      setWorkspaceId(data.workspace.id);
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong"); }
    finally { setLoading(false); }
  }

  if (workspaceId) return <Card><CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"><div><p className="font-medium text-foreground">Workspace ready</p><p className="text-xs text-muted-foreground">This browser is connected to your saved workspace.</p></div><Button variant="outline" size="sm" onClick={() => { localStorage.removeItem("citable_workspace"); setWorkspaceId(""); }}>Switch workspace</Button></CardContent></Card>;
  return <Card><CardContent className="p-6"><h2 className="font-semibold text-foreground">Create your workspace</h2><p className="text-sm text-muted-foreground mt-1 mb-4">Start by creating a workspace for your documents and chatbot.</p><form onSubmit={createWorkspace} className="flex flex-col sm:flex-row gap-2"><Input value={name} onChange={e => setName(e.target.value)} placeholder="Workspace name" maxLength={80} required /><Button disabled={loading || !name.trim()}>{loading ? "Creating…" : "Create workspace"}</Button></form>{error && <p role="alert" className="text-sm text-rose-600 mt-3">{error}</p>}<p className="text-xs text-muted-foreground mt-3">Authentication is temporarily disabled. Workspace access is not private until sign-in is added.</p></CardContent></Card>;
}
