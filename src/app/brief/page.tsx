"use client";

import { useState, useEffect } from "react";

export default function BriefPage() {
  const [token] = useState("");
  const [workspaceId] = useState("");
  const [brief, setBrief] = useState<{
    periodStart: string;
    periodEnd: string;
    gapsOpened: number;
    gapsClosed: number;
    topQuestions: { question: string; count: number }[];
    newDocs: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
    <div className="max-w-4xl mx-auto p-4">
      <h2 className="text-xl font-bold mb-4">Weekly Brief</h2>
      <p className="text-sm text-muted-foreground mb-6">
        How your bot is improving — gaps found, closed, and new docs added.
      </p>

      {token && workspaceId ? (
        <>
          {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading brief…</p>
          ) : !brief ? (
            <p className="text-sm text-muted-foreground">No data yet.</p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-card rounded-lg p-4 border border-border">
                  <p className="text-xs text-muted-foreground">Gaps opened</p>
                  <p className="text-2xl font-bold text-foreground">{brief.gapsOpened}</p>
                </div>
                <div className="bg-card rounded-lg p-4 border border-border">
                  <p className="text-xs text-muted-foreground">Gaps closed</p>
                  <p className="text-2xl font-bold text-foreground">{brief.gapsClosed}</p>
                </div>
                <div className="bg-card rounded-lg p-4 border border-border">
                  <p className="text-xs text-muted-foreground">New docs added</p>
                  <p className="text-2xl font-bold text-foreground">{brief.newDocs}</p>
                </div>
              </div>

              {brief.topQuestions.length > 0 && (
                <div className="bg-card border-border p-4">
                  <h3 className="text-sm font-semibold text-foreground mb-3">Top questions this week</h3>
                  <ul className="space-y-2">
                    {brief.topQuestions.map((q, i) => (
                      <li key={i} className="text-sm text-foreground flex justify-between">
                        <span>{q.question}</span>
                        <span className="font-mono text-xs text-muted-foreground">{q.count}x</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-4 text-xs text-muted-foreground">
                Period:{" "}
                {new Date(brief.periodStart).toLocaleDateString()} —{" "}
                {new Date(brief.periodEnd).toLocaleDateString()}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="bg-card rounded-lg p-4 border border-border">
          <p className="text-sm text-muted-foreground">
            Enter your token and workspace ID to view your weekly brief.
          </p>
        </div>
      )}
    </div>
  );
}
