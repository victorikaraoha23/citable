"use client";

import { useState } from "react";

export default function SourcesPage() {
  const [token, setToken] = useState(localStorage.getItem("citable_token") || "");
  const [workspaceId, setWorkspaceId] = useState(localStorage.getItem("citable_workspace") || "");
  const [kind, setKind] = useState("md");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const addSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) {
      setError("Title and content are required");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/sources", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ workspaceId, title, kind, content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Request failed");
      setSuccess(`Source "${title}" added with ${data.chunks.length} chunk(s).`);
      setTitle("");
      setContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h2 className="text-xl font-bold mb-4">Source Library</h2>
      <p className="text-sm text-[#5A5854] mb-6">
        Add docs your bot can learn from. Markdown, draft text, or paste content from any URL.
      </p>

      {token && workspaceId ? (
        <>
          {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
          {success && <p className="mb-2 text-sm text-green-600">{success}</p>}
          <form onSubmit={addSource} className="space-y-3">
            <div>
              <label className="text-xs block mb-1">Kind</label>
              <select
                className="border border-[#DCD9D0] rounded p-2 w-full text-sm"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
              >
                <option value="md">Markdown</option>
                <option value="draft">Draft text</option>
                <option value="url">URL content</option>
              </select>
            </div>
            <div>
              <label className="text-xs block mb-1">Title</label>
              <input
                className="border border-[#DCD9D0] rounded p-2 w-full text-sm"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs block mb-1">Content</label>
              <textarea
                className="border border-[#DCD9D0] rounded p-2 w-full text-sm"
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
            <button
              className="bg-[#DF1377] text-white px-6 py-3 rounded-lg text-sm font-medium hover:bg-[#C20E66] disabled:opacity-50"
              disabled={loading || !title || !content}
            >
              {loading ? "Adding…" : "Add Source"}
            </button>
          </form>
        </>
      ) : (
        <div className="bg-[#ECEAE4] rounded-lg p-4 border border-[#DCD9D0]">
          <p className="text-sm text-[#5A5854]">
            Enter your token and workspace ID to add sources.
          </p>
        </div>
      )}
    </div>
  );
}
