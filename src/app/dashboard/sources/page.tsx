"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Source {
  id: string;
  title: string;
  kind: string;
  rawText: string;
  addedAt: string;
  status: string;
}

export default function SourcesPage() {
  const [token, setToken] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [kind, setKind] = useState("md");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sources, setSources] = useState<Source[]>([]);

  useEffect(() => {
    setToken(localStorage.getItem("citable_token") || "");
    setWorkspaceId(localStorage.getItem("citable_workspace") || "");
  }, []);

  const addSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) {
      setError("Title and content are required");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/sources", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ workspaceId, title, kind, content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Request failed");
      setSuccess(`Source "${title}" added with ${data.chunks.length} chunk(s).`);
      setTitle("");
      setContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardShell title="Sources">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Source Library</h1>
            <p className="text-sm text-muted-foreground">
              Add docs your bot can learn from.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={token && workspaceId ? "secondary" : "destructive"}>
              {token && workspaceId ? "Connected" : "Not connected"}
            </Badge>
          </div>
        </div>

        {!token || !workspaceId ? (
          <Card>
            <CardContent className="p-6 text-center">
              <h2 className="text-lg font-semibold mb-2">
                Connect to add sources
              </h2>
              <p className="text-sm text-muted-foreground mb-4">
                Enter your token and workspace ID to add sources.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
                <Input
                  placeholder="Token"
                  value={token}
                  onChange={(e) => {
                    setToken(e.target.value);
                    localStorage.setItem("citable_token", e.target.value);
                  }}
                />
                <Input
                  placeholder="Workspace ID"
                  value={workspaceId}
                  onChange={(e) => {
                    setWorkspaceId(e.target.value);
                    localStorage.setItem("citable_workspace", e.target.value);
                  }}
                />
                <Button onClick={() => window.location.reload()}>
                  Connect
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {error && (
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-red-600">{error}</p>
                </CardContent>
              </Card>
            )}
            {success && (
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-green-600">{success}</p>
                </CardContent>
              </Card>
            )}
            <form onSubmit={addSource} className="space-y-3">
              <div>
                <label className="text-xs block mb-1">Kind</label>
                <select
                  className="border border-input rounded p-2 w-full text-sm"
                  value={kind}
                  onChange={(e) => setKind(e.target.value)}
                >
                  <option value="md">Markdown</option>
                  <option value="draft">Draft text</option>
                  <option value="url">URL content</option>
                </select>
              </div>
              <div>
                <label className="text-xs block mb-1">Title</label>
                <Input
                  className="w-full"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs block mb-1">Content</label>
                <textarea
                  className="border border-input rounded p-2 w-full text-sm"
                  rows={6}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </div>
              <Button
                className="w-full"
                disabled={loading || !title || !content}
              >
                {loading ? "Adding…" : "Add Source"}
              </Button>
            </form>

            {sources.length > 0 && (
              <div className="mt-8">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Recent sources
                </h2>
                <div className="space-y-2">
                  {sources.map((s: Source) => (
                    <Card key={s.id} className="p-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {s.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {s.kind} • {s.status}
                          </p>
                        </div>
                        <Badge variant="secondary">{s.kind.toUpperCase()}</Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardShell>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-file file:border-0 file:text-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      {...props}
    />
  );
}

function DashboardShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopNav title={title} />
        <main className="flex-1 overflow-y-auto bg-[#F7F6F2] p-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-full w-64 border-r border-input bg-background z-50">
      <div className="flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="text-indigo-600 font-bold text-xl">MG</span>
          <span className="font-bold text-xl tracking-tight">MeterGuard</span>
        </div>
      </div>
      <nav className="mt-4 px-3 space-y-1">
        {[
          { name: "Dashboard", href: "/dashboard", icon: "📊" },
          { name: "Chat", href: "/dashboard/chat", icon: "💬" },
          { name: "Gaps", href: "/dashboard/gaps", icon: "⚠️" },
          { name: "Brief", href: "/dashboard/brief", icon: "📋" },
          { name: "Sources", href: "/dashboard/sources", icon: "📚" },
        ].map((item) => (
          <a
            key={item.name}
            href={item.href}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors text-foreground hover:bg-accent"
          >
            <span>{item.icon}</span>
            {item.name}
          </a>
        ))}
      </nav>
    </aside>
  );
}

function TopNav({ title }: { title: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-input bg-background/80 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="text-indigo-600 font-bold text-xl">MG</span>
          <span className="font-bold text-xl tracking-tight">MeterGuard</span>
        </div>
        <div className="ml-auto text-sm font-medium text-foreground">
          {title}
        </div>
      </div>
    </header>
  );
}
