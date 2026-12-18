"use client";

import { useState, useEffect } from "react";

export default function GapsPage() {
  const [token, setToken] = useState(localStorage.getItem("citable_token") || "");
  const [workspaceId, setWorkspaceId] = useState(localStorage.getItem("citable_workspace") || "");
  const [gaps, setGaps] = useState<{ id: string; questionText: string; reason: string; status: string; draftText?: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

  const approveDraft = async (gapId: string, draftText: string) => {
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
      <p className="text-sm text-[#5A5854] mb-6">
        Questions the bot couldn't answer confidently. Review and approve drafts to improve your docs.
      </p>

      {token && workspaceId ? (
        <>
          {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
          {loading ? (
            <p className="text-sm text-[#5A5854]">Loading gaps…</p>
          ) : gaps.length === 0 ? (
            <div className="bg-[#ECEAE4] rounded-lg p-8 text-center border border-[#DCD9D0]">
              <p className="text-sm text-[#5A5854]">No gaps. Your docs are covering all questions.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {gaps.map((g) => (
                <div key={g.id} className="bg-[#F7F6F2] rounded-lg border border-[#DCD9D0] p-4">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-semibold text-[#DF1377]">{g.reason}</span>
                    <span className="text-xs text-[#5A5854]">{g.status}</span>
                  </div>
                  <p className="text-[#161614] text-sm mb-3">{g.questionText}</p>
                  {g.draftText && (
                    <div className="bg-white rounded border border-[#DCD9D0] p-3 mb-3">
                      <h4 className="text-xs font-semibold text-[#161614] mb-1">Draft answer</h4>
                      <p className="text-sm text-[#5A5854]">{g.draftText}</p>
                    </div>
                  )}
                  {g.status === "open" && g.draftText ? (
                    <button
                      onClick={() => approveDraft(g.id, g.draftText!)}
                      className="text-xs bg-[#DF1377] text-white px-3 py-1.5 rounded hover:bg-[#C20E66]"
                    >
                      Approve draft
                    </button>
                  ) : (
                    g.status === "closed" ? (
                      <span className="text-xs text-green-600 font-medium">Approved & closed</span>
                    ) : (
                      <span className="text-xs text-[#5A5854]">No draft yet</span>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="bg-[#ECEAE4] rounded-lg p-4 border border-[#DCD9D0]">
          <p className="text-sm text-[#5A5854]">Enter your token and workspace ID to view gaps.</p>
        </div>
      )}
    </div>
  );
}
