"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface Gap {
  id: string;
  questionText: string;
  reason: string;
  status: string;
  draftText?: string;
  draftId?: string | null;
}

export default function GapsPage() {
    const [workspaceId, setWorkspaceId] = useState("");
  const [gaps, setGaps] = useState<Gap[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setWorkspaceId(localStorage.getItem("citable_workspace") || "");
  }, []);

  const fetchGaps = async () => {
    if (!workspaceId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/gaps?workspaceId=${workspaceId}`);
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
    if (workspaceId) fetchGaps();
  }, [workspaceId]);

  const approveDraft = async (draftId: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/drafts/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId, workspaceId }),
      });
      if (!res.ok) throw new Error("Failed to approve draft");
      setGaps((prev) => prev.map((g) => (g.draftId === draftId ? { ...g, status: "closed" } : g)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-7">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="page-title">Gaps Feed</h1>
                <p className="text-sm text-muted-foreground">
                  Questions the bot couldn't answer confidently.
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
                    Connect to view gaps
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    Create a workspace from the dashboard to review gaps.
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
                            <div className="bg-card rounded-xl border border-border bg-muted/50 p-4 mb-3">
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
                              onClick={() => g.draftId && approveDraft(g.draftId)}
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
  );
}
