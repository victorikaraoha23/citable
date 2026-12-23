"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { WorkspaceSetup } from "@/components/workspace-setup";
import { workspaceHeaders } from "@/lib/workspace-client";

type Summary = { sources: number; gaps: number; processing: number; failed: number; widgetReady: boolean };

export default function DashboardHome() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [summary, setSummary] = useState<Summary>({ sources: 0, gaps: 0, processing: 0, failed: 0, widgetReady: false });
  const [loading, setLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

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
    ]).then(([sourceData, gapData, widget]) => {
      if (!cancelled) {
        const sources = sourceData.sources || [];
        setSummary({ sources: sources.length, gaps: (gapData.gaps || []).length, processing: sources.filter((s: {status:string}) => s.status === "processing").length, failed: sources.filter((s: {status:string}) => s.status === "failed").length, widgetReady: Boolean(widget.widgetKey) });
      }
    }).catch(() => {
      if (!cancelled) setSummaryError("We couldn’t load the workspace overview. Your data has not been changed.");
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [workspaceId, refreshKey]);

  const nextStep = summary.sources === 0
    ? { title: "Add your first source", description: "Start with a help article, FAQ, or support document. Citable will prepare it for evidence-backed answers.", href: "/dashboard/sources", action: "Add a source" }
    : summary.failed > 0
      ? { title: "Fix an import that needs attention", description: "Some documents could not be processed. Review the source library and retry after correcting the issue.", href: "/dashboard/sources", action: "Review sources" }
      : summary.gaps > 0
        ? { title: "Improve an unanswered question", description: "Review knowledge gaps and approve documentation only after checking the suggested answer.", href: "/dashboard/gaps", action: "Review gaps" }
        : { title: "Test an answer", description: "Ask a real customer question and inspect the evidence Citable uses to answer it.", href: "/dashboard/chat", action: "Ask Citable" };

  return <div className="space-y-8">
    <section className="page-header mb-0">
      <div><p className="eyebrow mb-2">WORKSPACE OVERVIEW</p><h1 className="page-title">Your knowledge, <span className="editorial-italic text-[#39734e]">in focus.</span></h1><p className="page-subtitle">A clear view of your sources, unanswered questions, and customer-facing assistant.</p></div>
      {workspaceId && <button onClick={() => setRefreshKey(v => v + 1)} disabled={loading} className="secondary-link shrink-0 disabled:opacity-50">{loading ? "Refreshing…" : "Refresh overview ↻"}</button>}
    </section>

    <WorkspaceSetup onWorkspaceChange={id => { setWorkspaceId(id); if (!id) setSummary({ sources: 0, gaps: 0, processing: 0, failed: 0, widgetReady: false }); }} />

    {workspaceId && <>
      {summaryError && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300"><span>{summaryError}</span><button onClick={() => setRefreshKey(v => v + 1)} className="font-semibold underline underline-offset-2">Try again</button></div>}

      <section aria-label="Workspace activity" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/dashboard/sources" className="surface group p-5 transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between"><p className="eyebrow">SOURCES</p><span className="text-lg text-[#39734e]">▤</span></div><p className="metric-number mt-4">{loading ? "—" : summary.sources}</p><p className="mt-1 text-xs text-muted-foreground">Documents in your library</p><p className="mt-4 text-[10px] font-semibold text-[#286141] dark:text-[#b9dfc5]">Manage sources →</p></Link>
        <Link href="/dashboard/gaps" className="surface group p-5 transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between"><p className="eyebrow">KNOWLEDGE GAPS</p><span className="text-lg text-[#9a783b]">◌</span></div><p className="metric-number mt-4">{loading ? "—" : summary.gaps}</p><p className="mt-1 text-xs text-muted-foreground">Questions needing attention</p><p className="mt-4 text-[10px] font-semibold text-[#286141] dark:text-[#b9dfc5]">Review gaps →</p></Link>
        <Link href="/dashboard/sources" className="surface group p-5 transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between"><p className="eyebrow">IMPORT HEALTH</p><span className="text-lg text-[#39734e]">↗</span></div><p className="metric-number mt-4">{loading ? "—" : summary.processing + summary.failed}</p><p className="mt-1 text-xs text-muted-foreground">{summary.failed} failed · {summary.processing} processing</p><p className="mt-4 text-[10px] font-semibold text-[#286141] dark:text-[#b9dfc5]">Check import status →</p></Link>
        <Link href="/dashboard/widget" className="surface group p-5 transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between"><p className="eyebrow">WEBSITE CHAT</p><span className="text-lg text-[#39734e]">⌘</span></div><p className="mt-4 text-xl font-semibold tracking-[-.04em]">{loading ? "Checking…" : summary.widgetReady ? "Connected" : "Not connected"}</p><p className="mt-1 text-xs text-muted-foreground">Customer-facing assistant</p><p className="mt-4 text-[10px] font-semibold text-[#286141] dark:text-[#b9dfc5]">Configure website chat →</p></Link>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.3fr_.7fr]">
        <div className="flex flex-col justify-between gap-5 rounded-[22px] bg-[#173c2c] p-6 text-white shadow-[0_14px_36px_rgba(23,60,44,.12)] sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-xl"><p className="text-[9px] font-bold uppercase tracking-[.17em] text-[#d9f078]">RECOMMENDED NEXT STEP</p><h2 className="mt-3 font-serif text-[28px] leading-tight tracking-[-.04em]">{nextStep.title}</h2><p className="mt-2 text-xs leading-6 text-[#d0dfd3]">{nextStep.description}</p></div>
          <Link href={nextStep.href} className="inline-flex h-11 shrink-0 items-center justify-center gap-3 rounded-xl bg-[#d9f078] px-5 text-xs font-bold text-[#173c2c] transition hover:bg-[#e5f99a]">{nextStep.action} <span>↗</span></Link>
        </div>
        <aside className="surface p-5 sm:p-6"><p className="eyebrow">HOW CITABLE WORKS</p><ol className="mt-4 space-y-4 text-xs"><li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#eaf2ec] font-semibold text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">1</span><span><strong className="block">Connect your knowledge</strong><span className="mt-1 block leading-5 text-muted-foreground">Import help articles, policies, PDFs, and guides.</span></span></li><li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#eaf2ec] font-semibold text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">2</span><span><strong className="block">Test real questions</strong><span className="mt-1 block leading-5 text-muted-foreground">Answers link back to the source evidence.</span></span></li><li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#eaf2ec] font-semibold text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">3</span><span><strong className="block">Close knowledge gaps</strong><span className="mt-1 block leading-5 text-muted-foreground">Review and approve improvements before they go live.</span></span></li></ol></aside>
      </section>
    </>}
  </div>;
}
