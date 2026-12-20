"use client";

import { useState, useEffect } from "react";

export default function GapsPage() {
  const [token] = useState("");
  const [workspaceId] = useState("");
  const [gaps, setGaps] = useState<{ id: string; questionText: string; reason: string; status: string; draftText?: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Token/workspaceId loaded from localStorage by parent or set manually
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

  const approveDraft = async (gapId: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/drafts/approve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ gapId }),
      });
      if (!res.ok) throw new Error("Failed to approve draft");
      setGaps((prev) => prev.map((g) => (g.id === gapId ? { ...g, status: "closed" } : g)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token && workspaceId) fetchGaps();
  }, [token, workspaceId]);

  return (
    <div className="max-w-4xl mx-auto p-4">
      <h2 className="text-xl font-bold mb-4">Gaps Feed</h2>
      <p className="text-sm text-muted-foreground mb-6">
        Questions the bot couldn't answer confidently. Review and approve drafts to improve your docs.
      </p>

      {token && workspaceId ? (
        <>
          {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading gaps…</p>
          ) : gaps.length === 0 ? (
            <div className="bg-card border-border">
              <p className="text-sm text-muted-foreground">No gaps. Your docs are covering all questions.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {gaps.map((g) => (
                <div key={g.id} className="bg-card rounded-lg border-border p-4">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-semibold text-destructive">{g.reason}</span>
                    <span className="text-xs text-muted-foreground">{g.status}</span>
                  </div>
                  <p className="text-foreground text-sm mb-3">{g.questionText}</p>
                  {g.draftText && (
                    <div className="rounded border-border p-3 mb-3">
                      <h4 className="text-xs font-semibold text-foreground mb-1">Draft answer</h4>
                      <p className="text-sm text-muted-foreground">{g.draftText}</p>
                    </div>
                  )}
                  {g.status === "open" && g.draftText ? (
                    <button
                      onClick={() => approveDraft(g.id)}
                      className="text-destructive"
                    >
                      Approve draft
                    </button>
                  ) : (
                    g.status === "closed" ? (
                      <span className="text-xs text-green-600 font-medium">Approved & closed</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">No draft yet</span>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="bg-card border-border">
          <p className="text-sm text-muted-foreground">Enter your token and workspace ID to view gaps.</p>
        </div>
      )}
    </div>
  );
}
