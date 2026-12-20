"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
interface Source {
  id: string;
  title: string;
  kind: string;
  rawText: string;
  addedAt: string;
  status: string;
}

export default function SourcesPage() {
    const [workspaceId, setWorkspaceId] = useState("");
  const [kind, setKind] = useState("md");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sources, setSources] = useState<Source[]>([]);

  useEffect(() => {
    setWorkspaceId(localStorage.getItem("citable_workspace") || "");
  }, []);

  const fetchSources = async () => {
    if (!workspaceId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/sources?workspaceId=${workspaceId}`);
      if (!res.ok) throw new Error("Failed to load sources");
      const data = await res.json();
      setSources(data.sources || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (workspaceId) fetchSources();
  }, [workspaceId]);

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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, title, kind, content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Request failed");
      setSuccess(`Source "${title}" added with ${data.chunks.length} chunk(s).`);
      setTitle("");
      setContent("");
      await fetchSources();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Source Library</h1>
                <p className="text-sm text-muted-foreground">
                  Add docs your bot can learn from.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={workspaceId ? "secondary" : "destructive"}
                >
                  {workspaceId ? "Workspace ready" : "No workspace"}
                </Badge>
              </div>
            </div>

            {!workspaceId ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <h2 className="text-lg font-semibold mb-2 text-foreground">
                    Connect to add sources
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    Create a workspace from the dashboard to add sources.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
                    <Button asChild><a href="/dashboard">Set up workspace</a></Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <>
                {error && (
                  <Card>
                    <CardContent className="p-4">
                      <p className="text-sm text-rose-600">{error}</p>
                    </CardContent>
                  </Card>
                )}
                {success && (
                  <Card>
                    <CardContent className="p-4">
                      <p className="text-sm text-emerald-600">{success}</p>
                    </CardContent>
                  </Card>
                )}
                <form onSubmit={addSource} className="space-y-3">
                  <div>
                    <label className="text-xs block mb-1 text-muted-foreground">Kind</label>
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
                    <label className="text-xs block mb-1 text-muted-foreground">Title</label>
                    <Input
                      className="w-full"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs block mb-1 text-muted-foreground">Content</label>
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
                              <p className="text-sm font-medium text-foreground">{s.title}</p>
                              <p className="text-xs text-muted-foreground">{s.kind} • {s.status}</p>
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
  );
}
