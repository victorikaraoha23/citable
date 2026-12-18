"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface Gap {
  id: string;
  questionText: string;
  reason: string;
  status: string;
  draftText?: string;
}

export default function GapsPage() {
  const [token, setToken] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [gaps, setGaps] = useState<Gap[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setToken(localStorage.getItem("citable_token") || "");
    setWorkspaceId(localStorage.getItem("citable_workspace") || "");
  }, []);

  const fetchGaps = async () => {
    if (!token || !workspaceId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/gaps?workspaceId=${workspaceId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to load gaps");
      const data = await res.json();
      setGaps(data.gaps || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token && workspaceId) fetchGaps();
  }, [token, workspaceId]);

  const approveDraft = async (gapId: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/drafts/approve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ draftId: gapId }),
      });
      if (!res.ok) throw new Error("Failed to approve draft");
      setGaps((prev) =>
        prev.map((g) => (g.id === gapId ? { ...g, status: "closed" } : g))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
          <div className="flex h-16 items-center justify-between px-4">
            <div className="flex items-center gap-2">
              <span className="text-primary font-bold text-xl">MG</span>
              <span className="font-bold text-xl tracking-tight">MeterGuard</span>
            </div>
            <div className="ml-auto text-sm font-medium text-foreground">Gaps</div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Gaps Feed</h1>
                <p className="text-sm text-muted-foreground">
                  Questions the bot couldn't answer confidently.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={token && workspaceId ? "secondary" : "destructive"}
                >
                  {token && workspaceId ? "Connected" : "Not connected"}
                </Badge>
              </div>
            </div>

            {!token || !workspaceId ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <h2 className="text-lg font-semibold mb-2 text-foreground">
                    Connect to view gaps
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    Enter your token and workspace ID to review gaps.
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
                      <p className="text-sm text-rose-600">{error}</p>
                    </CardContent>
                  </Card>
                )}
                {loading ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    Loading gaps…
                  </p>
                ) : gaps.length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <p className="text-muted-foreground">
                        No gaps. Your docs are covering all questions.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {gaps.map((g) => (
                      <Card key={g.id} className="border-b border-border last:border-0">
                        <CardContent className="p-5">
                          <div className="flex justify-between items-start mb-2">
                            <Badge
                              variant={
                                g.reason === "not_covered"
                                  ? "destructive"
                                  : g.reason === "low_confidence"
                                  ? "outline"
                                  : "secondary"
                              }
                            >
                              {g.reason.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                            </Badge>
                            <Badge variant="secondary">{g.status}</Badge>
                          </div>
                          <p className="text-foreground text-sm mb-3">
                            {g.questionText}
                          </p>
                          {g.draftText && (
                            <div className="bg-card rounded border border-input p-3 mb-3">
                              <h4 className="text-xs font-semibold text-foreground mb-1">
                                Draft answer
                              </h4>
                              <p className="text-sm text-muted-foreground">
                                {g.draftText}
                              </p>
                            </div>
                          )}
                          {g.status === "open" && g.draftText ? (
                            <Button
                              onClick={() => approveDraft(g.id)}
                              className="text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded hover:bg-primary/90"
                            >
                              Approve draft
                            </Button>
                          ) : (
                            g.status === "closed" ? (
                              <span className="text-xs text-emerald-600 font-medium">
                                Approved & closed
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                No draft yet
                              </span>
                            )
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
