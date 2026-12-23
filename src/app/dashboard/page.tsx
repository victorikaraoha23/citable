"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { WorkspaceSetup } from "@/components/workspace-setup";
import { getStoredWorkspace, workspaceHeaders } from "@/lib/workspace-client";

type Summary = { sources: number; gaps: number; widgetReady: boolean };

export default function DashboardHome() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [summary, setSummary] = useState<Summary>({ sources: 0, gaps: 0, widgetReady: false });
  const [loading, setLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => { setWorkspaceId(getStoredWorkspace()?.id || ""); }, []);
  useEffect(() => {
    if (!workspaceId) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    setSummaryError("");
    const headers = workspaceHeaders();
    Promise.all([
      fetch(`/api/sources?workspaceId=${encodeURIComponent(workspaceId)}`, { headers, cache: "no-store" }).then(async response => { if (!response.ok) throw new Error("sources"); return response.json(); }),
      fetch(`/api/gaps?workspaceId=${encodeURIComponent(workspaceId)}`, { headers, cache: "no-store" }).then(async response => { if (!response.ok) throw new Error("gaps"); return response.json(); }),
      fetch(`/api/widget/config?workspaceId=${encodeURIComponent(workspaceId)}`, { headers, cache: "no-store" }).then(response => response.ok ? response.json() : { widgetKey: null }),
    ]).then(([sources, gaps, widget]) => {
      if (!cancelled) setSummary({ sources: (sources.sources || []).length, gaps: (gaps.gaps || []).length, widgetReady: Boolean(widget.widgetKey) });
    }).catch(() => {
      if (!cancelled) setSummaryError("We couldn’t load the overview. Check your connection and try again.");
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [workspaceId, refreshKey]);

  const nextStep = summary.sources === 0
    ? { title: "Add your first source", description: "Start with a help article, FAQ, or support document.", href: "/dashboard/sources", action: "Add a source" }
    : summary.gaps > 0
      ? { title: "Review unanswered questions", description: "Turn missing answers into improvements to your knowledge base.", href: "/dashboard/gaps", action: "Review gaps" }
      : { title: "Try asking your knowledge", description: "Check how Citable answers using your connected sources.", href: "/dashboard/chat", action: "Ask Citable" };

  return <div className="space-y-7">
    <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div><p className="eyebrow mb-2">YOUR KNOWLEDGE, AT WORK</p><h1 className="page-title">Make every answer <span className="editorial-italic text-[#39734e]">count.</span></h1><p className="page-subtitle max-w-[560px]">Manage your team’s knowledge and see where better answers can be built.</p></div>
    </section>

    <WorkspaceSetup onWorkspaceChange={id => { setWorkspaceId(id); if (!id) setSummary({ sources: 0, gaps: 0, widgetReady: false }); }} />

    {workspaceId && <>
      {summaryError && <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300"><span>{summaryError}</span><button onClick={() => setRefreshKey(value => value + 1)} className="shrink-0 font-semibold underline underline-offset-2">Retry</button></div>}

      <section className="grid gap-3 sm:grid-cols-3">
        <Link href="/dashboard/sources" className="surface group p-5 transition hover:-translate-y-0.5 hover:shadow-md">
          <p className="eyebrow">SOURCE LIBRARY</p><p className="metric-number mt-4">{loading ? "—" : summary.sources.toString().padStart(2, "0")}</p><p className="mt-1 text-xs text-muted-foreground">Documents connected</p><p className="mt-4 text-[10px] font-semibold text-[#286141] dark:text-[#b9dfc5]">Open library →</p>
        </Link>
        <Link href="/dashboard/gaps" className="surface group p-5 transition hover:-translate-y-0.5 hover:shadow-md">
          <p className="eyebrow">KNOWLEDGE GAPS</p><p className="metric-number mt-4">{loading ? "—" : summary.gaps.toString().padStart(2, "0")}</p><p className="mt-1 text-xs text-muted-foreground">Questions needing an answer</p><p className="mt-4 text-[10px] font-semibold text-[#286141] dark:text-[#b9dfc5]">Review gaps →</p>
        </Link>
        <Link href="/dashboard/widget" className="surface group p-5 transition hover:-translate-y-0.5 hover:shadow-md">
          <p className="eyebrow">WEBSITE CHAT</p><p className="mt-4 text-xl font-semibold tracking-[-.04em]">{loading ? "Checking…" : summary.widgetReady ? "Connected" : "Not connected"}</p><p className="mt-1 text-xs text-muted-foreground">Customer-facing assistant</p><p className="mt-4 text-[10px] font-semibold text-[#286141] dark:text-[#b9dfc5]">Manage chat →</p>
        </Link>
      </section>

      <section className="flex flex-col justify-between gap-5 rounded-[22px] bg-[#173c2c] p-6 text-white shadow-[0_14px_36px_rgba(23,60,44,.12)] sm:flex-row sm:items-center sm:p-8">
        <div className="max-w-xl"><p className="text-[9px] font-bold uppercase tracking-[.17em] text-[#d9f078]">YOUR NEXT STEP</p><h2 className="mt-3 font-serif text-[28px] leading-tight tracking-[-.04em]">{nextStep.title}</h2><p className="mt-2 text-xs leading-6 text-[#d0dfd3]">{nextStep.description}</p></div>
        <Link href={nextStep.href} className="inline-flex h-11 shrink-0 items-center justify-center gap-3 rounded-xl bg-[#d9f078] px-5 text-xs font-bold text-[#173c2c] transition hover:bg-[#e5f99a]">{nextStep.action} <span>↗</span></Link>
      </section>

      <section className="flex flex-col gap-3 border-t border-[#e4e9df] pt-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-sm font-semibold">More in Citable</p><p className="mt-1 text-xs text-muted-foreground">Explore the tools that help your knowledge improve over time.</p></div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-[#286141] dark:text-[#b9dfc5]"><Link href="/dashboard/chat" className="hover:underline">Ask Citable</Link><Link href="/dashboard/brief" className="hover:underline">Weekly brief</Link><Link href="/dashboard/widget" className="hover:underline">Website chat</Link></div>
      </section>
    </>}
  </div>;
}
