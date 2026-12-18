"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface Citation {
  chunkId: string;
  sourceId: string;
  quote: string;
}

interface Gap {
  id: string;
  reason: string;
  status: string;
}

export default function ChatPage() {
  const [token, setToken] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Array<{
    question: string;
    answer: string;
    citations: Citation[];
    confidence: number;
    covered: boolean;
    gap: Gap | null;
  }>>([]);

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

    const currentQuestion = question;
    setQuestion("");

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ question: currentQuestion }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Request failed");

      setMessages((prev) => [
        ...prev,
        {
          question: currentQuestion,
          answer: data.answer,
          citations: data.citations || [],
          confidence: data.confidence || 0,
          covered: data.covered ?? false,
          gap: data.gap || null,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const confidenceColor = (c: number) =>
    c >= 0.7 ? "text-emerald-600" : c >= 0.4 ? "text-amber-600" : "text-rose-600";
  const confidenceBg = (c: number) =>
    c >= 0.7 ? "bg-emerald-50/50" : c >= 0.4 ? "bg-amber-50/50" : "bg-rose-50/50";
  const confidenceBorder = (c: number) =>
    c >= 0.7 ? "border-emerald-200/50" : c >= 0.4 ? "border-amber-200/50" : "border-rose-200/50";

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
          <div className="flex h-16 items-center justify-between px-4">
            <div className="flex items-center gap-2">
              <span className="text-primary font-bold text-xl">MG</span>
              <span className="font-bold text-xl tracking-tight">MeterGuard</span>
            </div>
            <div className="ml-auto text-sm font-medium text-foreground">Chat</div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-3xl mx-auto">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Ask Citable</h1>
                <p className="text-sm text-muted-foreground">
                  Every answer cites its source. Gaps become better docs.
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
                    Connect to start
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    Enter your API token and workspace ID to use the chat.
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
                <form onSubmit={ask} className="mb-6">
                  <div className="flex gap-2">
                    <Input
                      className="flex-1"
                      placeholder="Ask a question about your docs..."
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      disabled={loading}
                    />
                    <Button
                      className="px-6"
                      disabled={loading || !question.trim()}
                    >
                      {loading ? "Asking…" : "Ask"}
                    </Button>
                  </div>
                  {error && (
                    <p className="mt-2 text-sm text-rose-600">{error}</p>
                  )}
                </form>

                <div className="space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="flex items-center justify-center gap-2 mb-4">
                        <span className="text-primary">💬</span>
                        <p className="text-muted-foreground text-sm">No questions yet.</p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Ask something to get started.
                      </p>
                    </div>
                  ) : (
                    messages.map((m, i) => (
                      <Card key={i} className="border-b border-border last:border-0">
                        <CardContent className="p-5">
                          <div className="flex justify-between items-start mb-2">
                            <p className="text-sm font-semibold text-foreground">
                              {m.question}
                            </p>
                            <Badge
                              variant={m.confidence >= 0.7 ? "secondary" : "outline"}
                            className={cn(
                              m.confidence >= 0.7 ? "text-emerald-600" : "text-rose-600",
                              m.confidence >= 0.7 ? "bg-emerald-50/50" : "bg-rose-50/50",
                              m.confidence >= 0.7 ? "border-emerald-200/50" : "border-rose-200/50"
                            )}
                          >
                            {(m.confidence * 100).toFixed(0)}% confidence
                          </Badge>
                        </div>
                        <div className="prose prose-sm max-w-none text-foreground mb-4">
                          {m.answer}
                        </div>
                        {m.citations.length > 0 && (
                          <div className="mb-4">
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                              Citations
                            </h4>
                            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                              {m.citations.map((c, ci) => (
                                <li key={ci}>
                                  "{c.quote}"{" "}
                                  <span className="text-xs font-mono text-muted-foreground">
                                    [{c.chunkId}]
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {!m.covered && m.gap && (
                          <div className={cn(
                            "pt-3 border-t border-border bg-rose-50/50",
                            "rounded-lg border border-rose-100/50 dark:border-rose-900/20"
                          )}>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-rose-600 font-medium">⚠️ Gap detected</span>
                              <span className="text-muted-foreground">{m.gap.reason}</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              The bot couldn't answer confidently. A draft has been
                              created — review it in Gaps.
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
    </div>
  );
}
