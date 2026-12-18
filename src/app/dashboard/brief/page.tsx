"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
    <DashboardShell title="Weekly Brief">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Weekly Brief</h1>
            <p className="text-sm text-muted-foreground">
              Gaps found, closed, and docs added.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={token && workspaceId ? "secondary" : "destructive"}>
              {token && workspaceId ? "Connected" : "Not connected"}
            </Badge>
          </div>
        </div>

        {!token || !workspaceId ? (
          <Card>
            <CardContent className="p-6 text-center">
              <h2 className="text-lg font-semibold mb-2">Connect to view brief</h2>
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
                  <p className="text-sm text-red-600">{error}</p>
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
                  <MetricCard
                    title="Gaps opened"
                    value={brief.gapsOpened}
                    icon="⚠️"
                    color="text-red-600"
                  />
                  <MetricCard
                    title="Gaps closed"
                    value={brief.gapsClosed}
                    icon="✅"
                    color="text-green-600"
                  />
                  <MetricCard
                    title="New docs added"
                    value={brief.newDocs}
                    icon="📄"
                    color="text-indigo-600"
                  />
                </div>

                {brief.topQuestions.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Top questions this week</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <ul className="space-y-2">
                        {brief.topQuestions.map((q, i) => (
                          <li key={i} className="flex justify-between py-2 border-b border-input last:border-0">
                            <span className="text-sm text-foreground">{q.question}</span>
                            <span className="text-xs font-mono text-muted-foreground">
                              {q.count}x
                            </span>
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
    </DashboardShell>
  );
}

function MetricCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: string;
  color: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold">{value}</p>
        </div>
        <div className={`w-8 h-8 rounded flex items-center justify-center ${color}`}>
          {icon}
        </div>
      </div>
    </Card>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-file file:border-0 file:text-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      {...props}
    />
  );
}

function DashboardShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopNav title={title} />
        <main className="flex-1 overflow-y-auto bg-[#F7F6F2] p-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-full w-64 border-r border-input bg-background z-50">
      <div className="flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="text-indigo-600 font-bold text-xl">MG</span>
          <span className="font-bold text-xl tracking-tight">MeterGuard</span>
        </div>
      </div>
      <nav className="mt-4 px-3 space-y-1">
        {[
          { name: "Dashboard", href: "/dashboard", icon: "📊" },
          { name: "Chat", href: "/dashboard/chat", icon: "💬" },
          { name: "Gaps", href: "/dashboard/gaps", icon: "⚠️" },
          { name: "Brief", href: "/dashboard/brief", icon: "📋" },
          { name: "Sources", href: "/dashboard/sources", icon: "📚" },
        ].map((item) => (
          <a
            key={item.name}
            href={item.href}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors text-foreground hover:bg-accent"
          >
            <span>{item.icon}</span>
            {item.name}
          </a>
        ))}
      </nav>
    </aside>
  );
}

function TopNav({ title }: { title: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-input bg-background/80 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="text-indigo-600 font-bold text-xl">MG</span>
          <span className="font-bold text-xl tracking-tight">MeterGuard</span>
        </div>
        <div className="ml-auto text-sm font-medium text-foreground">
          {title}
        </div>
      </div>
    </header>
  );
}
