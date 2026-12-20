"use client";
import { workspaceHeaders } from "@/lib/workspace-client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface Brief {
  periodStart: string;
  periodEnd: string;
  gapsOpened: number;
  gapsClosed: number;
  topQuestions: { question: string; count: number }[];
  newDocs: number;
}

export default function BriefPage() {
    const [workspaceId, setWorkspaceId] = useState("");
  const [brief, setBrief] = useState<Brief | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setWorkspaceId(localStorage.getItem("citable_workspace") || "");
  }, []);

  const fetchBrief = async () => {
    if (!workspaceId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/brief?workspaceId=${workspaceId}`, { headers: workspaceHeaders() });
      if (!res.ok) throw new Error("Failed to load brief");
      const data = await res.json();
      setBrief(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (workspaceId) fetchBrief();
  }, [workspaceId]);

  return (
    <div className="mx-auto max-w-5xl space-y-7">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="page-title">Weekly Brief</h1>
                <p className="text-sm text-muted-foreground">
                  Gaps found, closed, and docs added.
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
                    Connect to view brief
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    Create a workspace from the dashboard to see your weekly brief.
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
                    Loading brief…
                  </p>
                ) : !brief ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No data yet.
                  </p>
                ) : (
                  <>
                    <div className="grid md:grid-cols-3 gap-6 mb-8">
                      <Card className="p-5">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-muted-foreground">Gaps opened</p>
                            <p className="page-title">{brief.gapsOpened}</p>
                          </div>
                          <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center text-rose-600">
                            ⚠️
                          </div>
                        </div>
                      </Card>
                      <Card className="p-5">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-muted-foreground">Gaps closed</p>
                            <p className="page-title">{brief.gapsClosed}</p>
                          </div>
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                            ✅
                          </div>
                        </div>
                      </Card>
                      <Card className="p-5">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-muted-foreground">New docs added</p>
                            <p className="page-title">{brief.newDocs}</p>
                          </div>
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                            📄
                          </div>
                        </div>
                      </Card>
                    </div>

                    {brief.topQuestions.length > 0 && (
                      <Card>
                        <CardContent className="p-5">
                          <h3 className="text-sm font-semibold text-foreground mb-3">Top questions this week</h3>
                          <ul className="space-y-2">
                            {brief.topQuestions.map((q, i) => (
                              <li key={i} className="flex justify-between py-2 border-b border-border last:border-0">
                                <span className="text-sm text-foreground">{q.question}</span>
                                <span className="text-xs font-mono text-muted-foreground">{q.count}x</span>
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    )}

                    <div className="mt-4 text-xs text-muted-foreground">
                      Period:{" "}
                      {new Date(brief.periodStart).toLocaleDateString()} —{" "}
                      {new Date(brief.periodEnd).toLocaleDateString()}
                    </div>
                  </>
                )}
              </>
            )}
    </div>
  );
}
