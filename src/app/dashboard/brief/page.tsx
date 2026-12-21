"use client";
import Link from "next/link";
import { getStoredWorkspace, workspaceHeaders } from "@/lib/workspace-client";
import { WorkspaceGate } from "@/components/workspace-gate";

import { useState, useEffect } from "react";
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
    setWorkspaceId(getStoredWorkspace()?.id || "");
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
            <div className="page-header mb-0"><div><p className="eyebrow mb-2">WHAT CHANGED</p><h1 className="page-title">Weekly brief</h1><p className="page-subtitle">A clear summary of the questions people asked and how your knowledge base improved.</p></div></div>

            {!workspaceId ? (
              <WorkspaceGate description="Your brief summarizes questions, knowledge gaps, and improvements from the workspace. Create a workspace to start collecting that activity." />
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
                ) : !brief || (brief.gapsOpened === 0 && brief.gapsClosed === 0 && brief.newDocs === 0 && brief.topQuestions.length === 0) ? (
                  <div className="surface p-8 text-center sm:p-10">
                    <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-[#edf4ef] text-lg text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">↗</span>
                    <h2 className="mt-4 text-base font-semibold">Your first brief is waiting for activity</h2>
                    <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-muted-foreground">Add your support documents and ask a few real questions. Citable will summarize the last seven days of activity here.</p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2"><Link href="/dashboard/sources" className="action-link">Add documents →</Link><Link href="/dashboard/chat" className="secondary-link">Ask Citable ↗</Link></div>
                  </div>
                ) : (
                  <>
                    <div className="grid gap-3 md:grid-cols-3">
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
                      <Card className="overflow-hidden">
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
