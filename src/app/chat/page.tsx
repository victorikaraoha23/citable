"use client";

import { useState, useEffect } from "react";

export default function ChatPanel() {
  const [token, setToken] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [citations, setCitations] = useState<{ chunkId: string; sourceId: string; quote: string }[]>([]);
  const [confidence, setConfidence] = useState(0);
  const [gap, setGap] = useState<{ id: string; reason: string; status: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setToken(localStorage.getItem("citable_token") || "");
    setWorkspaceId(localStorage.getItem("citable_workspace") || "");
  }, []);

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError("");
    setAnswer("");
    setCitations([]);
    setConfidence(0);
    setGap(null);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Request failed");
      setAnswer(data.answer);
      setCitations(data.citations || []);
      setConfidence(data.confidence || 0);
      if (data.gap) setGap(data.gap);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4">
      <div className="mb-6 p-4 bg-[#ECEAE4] rounded-lg border border-[#DCD9D0]">
        <h2 className="text-xl font-bold mb-2">Chat with Citable</h2>
        <p className="text-sm text-[#5A5854]">
          Ask a question about your docs. Every answer cites its source.
        </p>
        {token && workspaceId ? (
          <p className="text-xs text-[#5A5854] mt-2">Connected as {workspaceId}</p>
        ) : (
          <div className="mt-2">
            <label className="text-xs block mb-1">Token</label>
            <input
              className="border border-[#DCD9D0] rounded p-2 w-full text-sm"
              value={token}
              onChange={(e) => {
                setToken(e.target.value);
                localStorage.setItem("citable_token", e.target.value);
              }}
            />
            <label className="text-xs block mt-2 mb-1">Workspace ID</label>
            <input
              className="border border-[#DCD9D0] rounded p-2 w-full text-sm"
              value={workspaceId}
              onChange={(e) => {
                setWorkspaceId(e.target.value);
                localStorage.setItem("citable_workspace", e.target.value);
              }}
            />
          </div>
        )}
      </div>

      {token && workspaceId ? (
        <>
          <form onSubmit={ask} className="mb-6">
            <div className="flex gap-2">
              <input
                className="flex-1 border border-[#DCD9D0] rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#DF1377]"
                placeholder="Ask a question about your docs..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                disabled={loading}
              />
              <button
                className="bg-[#DF1377] text-white px-6 py-3 rounded-lg text-sm font-medium hover:bg-[#C20E66] disabled:opacity-50"
                disabled={loading || !question.trim()}
              >
                {loading ? "Asking…" : "Ask"}
              </button>
            </div>
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          </form>

          {answer && (
            <div className="bg-[#F7F6F2] rounded-lg border border-[#DCD9D0] p-4 mb-4">
              <h3 className="text-sm font-semibold text-[#161614] mb-2">Answer</h3>
              <p className="text-[#161614] mb-3">{answer}</p>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs font-semibold">Confidence:</span>
                <span
                  className={`text-xs font-bold ${
                    confidence >= 70 ? "text-green-600" : confidence >= 40 ? "text-yellow-600" : "text-red-600"
                  }`}
                >
                  {(confidence * 100).toFixed(0)}%
                </span>
              </div>
              {citations.length > 0 && (
                <>
                  <h4 className="text-xs font-semibold text-[#5A5854] mb-1">Citations</h4>
                  <ul className="list-disc list-inside text-sm text-[#5A5854] space-y-1">
                    {citations.map((c, i) => (
                      <li key={i}>
                        "{c.quote}" — <span className="font-mono text-xs">[{c.chunkId}]</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {gap && (
                <div className="mt-4 p-3 bg-yellow-50 rounded border border-yellow-200">
                  <h4 className="text-xs font-semibold text-yellow-800 mb-1">
                    ⚠️ Gap detected ({gap.reason})
                  </h4>
                  <p className="text-xs text-[#5A5854]">
                    The bot couldn't answer confidently. A draft has been created for your review.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="bg-[#ECEAE4] rounded-lg p-4 border border-[#DCD9D0]">
          <p className="text-sm text-[#5A5854]">
            Enter your token and workspace ID to start asking questions.
          </p>
        </div>
      )}
    </div>
  );
}
