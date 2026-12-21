"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { WorkspaceSetup } from "@/components/workspace-setup";
import { getStoredWorkspace, workspaceHeaders } from "@/lib/workspace-client";

type Summary = { sources: number; gaps: number; widgetReady: boolean };
const actions = [
  { number: "01", title: "Give Citable your knowledge", description: "Bring in the documents your team already trusts.", href: "/dashboard/sources", label: "Build your library", symbol: "↗", tone: "moss" },
  { number: "02", title: "See what your docs can answer", description: "Ask real questions and inspect the evidence.", href: "/dashboard/chat", label: "Ask your knowledge", symbol: "⌕", tone: "cream" },
  { number: "03", title: "Put answers on your website", description: "Give customers a direct route to reliable help.", href: "/dashboard/widget", label: "Set up your chat", symbol: "⌘", tone: "lime" },
];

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
      fetch(`/api/sources?workspaceId=${encodeURIComponent(workspaceId)}`, { headers }).then(r => r.ok ? r.json() : Promise.reject()),
      fetch(`/api/gaps?workspaceId=${encodeURIComponent(workspaceId)}`, { headers }).then(r => r.ok ? r.json() : Promise.reject()),
      fetch(`/api/widget/config?workspaceId=${encodeURIComponent(workspaceId)}`, { headers }).then(r => r.ok ? r.json() : { widgetKey: null }),
    ]).then(([sources, gaps, widget]) => {
      if (!cancelled) setSummary({ sources: (sources.sources || []).length, gaps: (gaps.gaps || []).length, widgetReady: Boolean(widget.widgetKey) });
    }).catch(() => {
      if (!cancelled) setSummaryError("We could not load your workspace overview. Check your connection and sign in again if your session has expired, then retry.");
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [workspaceId, refreshKey]);

  return <div className="space-y-9">
    <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="eyebrow mb-3">YOUR KNOWLEDGE, AT WORK</p><h1 className="page-title max-w-[680px]">Make every answer <span className="editorial-italic text-[#39734e]">count.</span></h1><p className="page-subtitle max-w-[560px]">A clear view of what Citable knows, what it can answer, and where your knowledge can grow.</p></div>
      {workspaceId && <Link href="/dashboard/sources" className="action-link w-fit">＋ Add knowledge</Link>}
    </section>

    <WorkspaceSetup onWorkspaceChange={(id) => { setWorkspaceId(id); if (!id) setSummary({ sources: 0, gaps: 0, widgetReady: false }); }} />

    {workspaceId && <>
      {summaryError && <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 sm:flex-row sm:items-center sm:justify-between dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300"><span>{summaryError}</span><button onClick={() => setRefreshKey(value => value + 1)} className="font-semibold underline underline-offset-2">Retry</button></div>}
      <section className="relative isolate overflow-hidden rounded-[26px] bg-[#173c2c] px-6 py-7 text-white shadow-[0_18px_45px_rgba(23,60,44,.13)] sm:px-9 sm:py-9">
        <div className="dashboard-grid pointer-events-none absolute inset-0 opacity-[.13]" />
        <div className="pointer-events-none absolute -right-16 -top-36 h-[410px] w-[410px] rounded-full border border-white/15"/><div className="pointer-events-none absolute -right-2 -top-24 h-[290px] w-[290px] rounded-full border border-white/15"/><div className="pointer-events-none absolute right-[95px] top-[52px] h-3 w-3 rounded-full bg-[#d9f078] shadow-[0_0_28px_8px_rgba(217,240,120,.25)]"/>
        <div className="relative grid gap-8 lg:grid-cols-[1fr_260px] lg:items-end">
          <div className="max-w-[650px]"><div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[.07] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.16em] text-[#d5e7d9]"><span className="h-1.5 w-1.5 rounded-full bg-[#d9f078]"/> Your knowledge system</div><h2 className="font-serif text-[32px] font-normal leading-[1.04] tracking-[-.04em] sm:text-[43px]">Evidence in. <span className="italic text-[#d9f078]">Confidence</span> out.</h2><p className="mt-4 max-w-[480px] text-[12px] leading-6 text-[#d0dfd3]">Citable connects your documents to useful answers. When something is missing, it makes the gap visible instead of making something up.</p><Link href="/dashboard/chat" className="mt-6 inline-flex items-center gap-3 rounded-xl bg-[#d9f078] px-4 py-3 text-[11px] font-bold text-[#173c2c] transition hover:-translate-y-0.5 hover:bg-[#e5f99a]">Ask your knowledge base <span>↗</span></Link></div>
          <div className="relative rounded-2xl border border-white/15 bg-white/[.07] p-4 backdrop-blur-sm"><p className="text-[8px] font-bold uppercase tracking-[.18em] text-[#b8d4bf]">Your system pulse</p><div className="mt-4 flex items-end justify-between"><div><p className="font-serif text-[34px] leading-none tracking-[-.05em]">{loading ? "—" : summary.sources.toString().padStart(2,"0")}</p><p className="mt-1.5 text-[9px] text-[#c2d5c7]">Sources connected</p></div><div className="flex h-12 items-end gap-1">{[15,25,19,34,26,41,32,48,37,54,43,61].map((height,i)=><span key={i} className="w-[5px] rounded-t-full bg-[#d9f078]" style={{height:`${height}%`,opacity:.35+i*.055}}/>)}</div></div><div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-[9px]"><span className="text-[#b8d4bf]">Knowledge gaps</span><span className="font-semibold text-[#fff]">{loading ? "—" : summary.gaps}</span></div><div className="mt-2 flex items-center justify-between text-[9px]"><span className="text-[#b8d4bf]">Website chat</span><span className="font-semibold text-[#fff]">{loading ? "Checking" : summary.widgetReady ? "Ready" : "Not set up"}</span></div></div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="surface relative overflow-hidden p-5"><div className="flex items-center justify-between"><span className="eyebrow">SOURCE LIBRARY</span><span className="text-[19px] text-[#39734e]">▤</span></div><p className="metric-number mt-5">{loading ? "—" : summary.sources.toString().padStart(2,"0")}</p><p className="mt-2 text-[10px] text-muted-foreground">Documents Citable can draw from</p><div className="mt-5 h-1 overflow-hidden rounded-full bg-[#edf1eb] dark:bg-white/10"><div className="h-full w-[68%] rounded-full bg-[#4e8b61]"/></div></div>
        <Link href="/dashboard/gaps" className="surface group p-5 transition-all hover:-translate-y-1 hover:shadow-lg"><div className="flex items-center justify-between"><span className="eyebrow">OPEN QUESTIONS</span><span className="text-[19px] text-[#b28a42]">◌</span></div><p className="metric-number mt-5">{loading ? "—" : summary.gaps.toString().padStart(2,"0")}</p><p className="mt-2 text-[10px] text-muted-foreground">Knowledge gaps waiting for review</p><p className="mt-5 text-[10px] font-bold text-[#8a6a31]">Review the gaps <span className="inline-block transition-transform group-hover:translate-x-1">→</span></p></Link>
        <Link href="/dashboard/widget" className="surface group p-5 transition-all hover:-translate-y-1 hover:shadow-lg"><div className="flex items-center justify-between"><span className="eyebrow">CUSTOMER ACCESS</span><span className="text-[19px] text-[#39734e]">⌘</span></div><p className="mt-5 text-[23px] font-semibold leading-none tracking-[-.05em]">{loading ? "Checking…" : summary.widgetReady ? "Ready to install" : "Not connected"}</p><p className="mt-2 text-[10px] text-muted-foreground">Your website chat experience</p><p className="mt-5 text-[10px] font-bold text-[#39734e]">{summary.widgetReady ? "View installation" : "Connect your website"} <span className="inline-block transition-transform group-hover:translate-x-1">→</span></p></Link>
      </section>

      <section><div className="mb-4 flex items-end justify-between gap-4"><div><p className="eyebrow mb-1.5">THE SIMPLE WORKFLOW</p><h2 className="section-heading">Three moves from knowledge to better support.</h2></div><span className="hidden font-serif text-[13px] italic text-[#8a958b] sm:block">A system that gets smarter with you.</span></div><div className="grid gap-3 lg:grid-cols-3">{actions.map((action)=><Link key={action.href} href={action.href} className={`group relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[22px] border p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_35px_rgba(25,49,34,.09)] ${action.tone === "moss" ? "border-[#dce7dc] bg-[#edf3ed] dark:border-white/10 dark:bg-[#1a2a20]" : action.tone === "lime" ? "border-[#e6eacb] bg-[#f4f5e8] dark:border-white/10 dark:bg-[#282d1c]" : "border-[#e9e5d9] bg-[#fffefa] dark:border-white/10 dark:bg-[#151e18]"}`}><div className="flex items-center justify-between"><span className="text-[9px] font-bold tracking-[.18em] text-[#778579]">STEP {action.number}</span><span className="grid h-10 w-10 place-items-center rounded-full border border-current/10 bg-white/60 text-[18px] text-[#286141] transition-transform group-hover:rotate-[-8deg] dark:bg-white/5 dark:text-[#c7e8d0]">{action.symbol}</span></div><div><h3 className="max-w-[240px] font-serif text-[23px] leading-[1.08] tracking-[-.03em] text-[#1d3324] dark:text-[#eef5ef]">{action.title}</h3><p className="mt-2 max-w-[270px] text-[10px] leading-5 text-[#69776d] dark:text-[#aab6ad]">{action.description}</p><p className="mt-5 text-[10px] font-bold text-[#286141] dark:text-[#b9dfc5]">{action.label} <span className="inline-block transition-transform group-hover:translate-x-1">↗</span></p></div><span className="pointer-events-none absolute -bottom-12 -right-5 font-serif text-[110px] leading-none text-[#173c2c]/[.045] dark:text-white/[.04]">{action.number}</span></Link>)}</div></section>

      <section className="grid gap-3 lg:grid-cols-[1.15fr_.85fr]"><div className="surface dashboard-grid p-6 sm:p-7"><p className="eyebrow mb-3">THE CITABLE PROMISE</p><h2 className="max-w-[540px] font-serif text-[27px] leading-[1.08] tracking-[-.04em]">A chatbot should know when it <span className="italic text-[#39734e]">doesn’t know.</span></h2><p className="mt-3 max-w-[620px] text-[11px] leading-6 text-muted-foreground">Every answer points to its source. When the evidence is missing, Citable records the question as a gap and gives your team a way to improve the library.</p></div><Link href="/dashboard/brief" className="group flex items-center justify-between gap-4 rounded-[22px] bg-[#eaf2ec] p-6 transition-colors hover:bg-[#e2eee5] dark:bg-[#1d3528] dark:hover:bg-[#24412f]"><div><p className="eyebrow mb-2">YOUR KNOWLEDGE, EVOLVING</p><h3 className="font-serif text-[23px] leading-tight tracking-[-.03em] text-[#1d3324] dark:text-[#eef5ef]">The weekly brief</h3><p className="mt-2 max-w-[260px] text-[10px] leading-5 text-[#68776d] dark:text-[#b7c9bb]">See what people ask, what is missing, and what your team has improved.</p><p className="mt-4 text-[10px] font-bold text-[#286141] dark:text-[#b9dfc5]">Read the latest brief →</p></div><span className="font-serif text-[44px] italic text-[#5b8968]/50 transition-transform group-hover:translate-x-1">↗</span></Link></section>
    </>}
  </div>;
}
