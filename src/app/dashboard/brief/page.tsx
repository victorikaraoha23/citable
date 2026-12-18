"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface Brief {
  periodStart: string;
  periodEnd: string;
  gapsOpened: number;
  gapsClosed: number;
  topQuestions: { question: string; count: number }[];
  newDocs: number;
}

export default function BriefPage() {
  const [token, setToken] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [brief, setBrief] = useState<Brief | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setToken(localStorage.getItem("citable_token") || "");
    setWorkspaceId(localStorage.getItem("citable_workspace") || "");
  }, []);

  const fetchBrief = async () => {
    if (!token || !workspaceId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/brief?workspaceId=${workspaceId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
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
    if (token && workspaceId) fetchBrief();
  }, [token, workspaceId]);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
          <div className="flex h-16 items-center justify-between px-4">
            <div className="flex items-center gap-2">
              <span className="text-primary font-bold text-xl">MG</span>
              <span className="font-bold text-xl tracking-tight">MeterGuard</span>
            </div>
            <div className="ml-auto text-sm font-medium text-foreground">Brief</div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Weekly Brief</h1>
                <p className="text-sm text-muted-foreground">
                  Gaps found, closed, and docs added.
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
                    Connect to view brief
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    Enter your token and workspace ID to see your weekly brief.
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
                            <p className="text-2xl font-bold text-foreground">{brief.gapsOpened}</p>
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
                            <p className="text-2xl font-bold text-foreground">{brief.gapsClosed}</p>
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
                            <p className="text-2xl font-bold text-foreground">{brief.newDocs}</p>
                          </div>
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                            📄
                          </div>
                        </div>
                      </Card>
                    </div>

                    {brief.topQuestions.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm">Top questions this week</CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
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
                      Period:{' '}
                      {new Date(brief.periodStart).toLocaleDateString()} —{' '}
                      {new Date(brief.periodEnd).toLocaleDateString()}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
