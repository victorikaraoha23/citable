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
  addedAt: string;
  status: string;
}

export default function SourcesPage() {
    const [workspaceId, setWorkspaceId] = useState("");
  const [kind, setKind] = useState("md");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState("");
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

  const deleteSource = async (source: Source) => {
    if (!window.confirm(`Delete "${source.title}" and remove it from future answers?`)) return;
    setDeletingId(source.id);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/sources/${source.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Could not delete source.");
      setSources((current) => current.filter((item) => item.id !== source.id));
      setSuccess(`"${source.title}" was removed from your knowledge base.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete source.");
    } finally {
      setDeletingId("");
    }
  };

  const addSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((kind === "pdf" && !selectedFile) || (kind !== "pdf" && !content.trim()) || (kind === "md" || kind === "draft") && !title.trim()) {
      setError(kind === "pdf" ? "Choose a PDF file." : kind === "url" ? "Enter a website URL." : "Title and content are required.");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      let res: Response;
      if (kind === "pdf") {
        const form = new FormData();
        form.set("workspaceId", workspaceId);
        form.set("title", title);
        form.set("file", selectedFile as File);
        res = await fetch("/api/sources", { method: "POST", body: form });
      } else {
        res = await fetch("/api/sources", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ workspaceId, title, kind, content }),
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Request failed");
      setSuccess(`Source "${data.source.title}" added successfully.`);
      setTitle("");
      setContent("");
      setSelectedFile(null);
      await fetchSources();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="page-title">Source Library</h1>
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
                      className="field"
                      value={kind}
                      onChange={(e) => setKind(e.target.value)}
                    >
                      <option value="md">Markdown</option>
                      <option value="draft">Draft text</option>
                      <option value="url">Website URL</option>
                      <option value="pdf">PDF document</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs block mb-1 text-muted-foreground">Title</label>
                    <Input
                      className="w-full"
                      value={title}
                      placeholder={kind === "url" || kind === "pdf" ? "Optional — use the page or file name" : "e.g. Refund policy"}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>
                  {kind === "pdf" ? (
                    <div>
                      <label className="text-xs block mb-1 text-muted-foreground">PDF file (up to 4 MB, 100 pages)</label>
                      <Input type="file" accept="application/pdf,.pdf" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
                      <p className="mt-1 text-xs text-muted-foreground">Scanned PDFs without selectable text are not supported yet.</p>
                    </div>
                  ) : (
                    <div>
                      <label className="text-xs block mb-1 text-muted-foreground">{kind === "url" ? "Website URL" : "Content"}</label>
                      {kind === "url" ? (
                        <>
                          <Input className="w-full" type="url" placeholder="https://example.com/help/article" value={content} onChange={(e) => setContent(e.target.value)} />
                          <p className="mt-1 text-xs text-muted-foreground">Imports one public webpage at a time, not an entire website.</p>
                        </>
                      ) : (
                        <textarea className="field" rows={6} value={content} onChange={(e) => setContent(e.target.value)} />
                      )}
                    </div>
                  )}
                  <Button
                    className="w-full"
                    disabled={loading || (kind === "pdf" ? !selectedFile : !content.trim()) || ((kind === "md" || kind === "draft") && !title.trim())}
                  >
                    {loading ? "Importing…" : "Add Source"}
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
                              <p className="text-xs text-muted-foreground">{s.kind.toUpperCase()} • {s.status}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary">{s.kind.toUpperCase()}</Badge>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                disabled={deletingId === s.id || s.status === "processing"}
                                onClick={() => deleteSource(s)}
                                aria-label={`Delete ${s.title}`}
                              >
                                {deletingId === s.id ? "Removing…" : "Delete"}
                              </Button>
                            </div>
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
