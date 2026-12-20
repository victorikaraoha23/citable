"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { WorkspaceSetup } from "@/components/workspace-setup";
import { workspaceHeaders } from "@/lib/workspace-client";

type Summary = { sources: number; gaps: number; widgetReady: boolean };
const actions = [
  { title: "Add your documents", description: "Import help articles, policies, FAQs, or PDFs.", href: "/dashboard/sources", label: "Manage sources", icon: "▤" },
  { title: "Ask your knowledge base", description: "Test what your assistant can answer from the evidence.", href: "/dashboard/chat", label: "Ask a question", icon: "⌕" },
  { title: "Publish website chat", description: "Add a small support chat to your own website.", href: "/dashboard/widget", label: "Set up chat", icon: "⌘" },
];

export default function DashboardHome() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [summary, setSummary] = useState<Summary>({ sources: 0, gaps: 0, widgetReady: false });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setWorkspaceId(localStorage.getItem("citable_workspace") || "");
  }, []);

  useEffect(() => {
    if (!workspaceId) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    const headers = workspaceHeaders();
    Promise.all([
      fetch(`/api/sources?workspaceId=${encodeURIComponent(workspaceId)}`, { headers }).then(r => r.ok ? r.json() : Promise.reject()),
      fetch(`/api/gaps?workspaceId=${encodeURIComponent(workspaceId)}`, { headers }).then(r => r.ok ? r.json() : Promise.reject()),
      fetch(`/api/widget/config?workspaceId=${encodeURIComponent(workspaceId)}`, { headers }).then(r => r.ok ? r.json() : { widgetKey: null }),
    ]).then(([sources, gaps, widget]) => {
      if (!cancelled) setSummary({ sources: (sources.sources || []).length, gaps: (gaps.gaps || []).length, widgetReady: Boolean(widget.widgetKey) });
    }).catch(() => undefined).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [workspaceId]);

  return <div className="space-y-8">
    <section className="page-header mb-0"><div><p className="eyebrow mb-2">WORKSPACE OVERVIEW</p><h1 className="page-title">Your knowledge, in one place.</h1><p className="page-subtitle">Manage the information behind your support answers and see what needs attention.</p></div>{workspaceId && <Link href="/dashboard/sources" className="action-link w-fit">＋ Add a source</Link>}</section>
    <WorkspaceSetup onWorkspaceChange={(id) => { setWorkspaceId(id); if (!id) setSummary({ sources: 0, gaps: 0, widgetReady: false }); }} />
    {workspaceId && <>
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="surface p-4 sm:p-5"><div className="flex items-center justify-between"><span className="text-[11px] font-medium text-muted-foreground">Knowledge sources</span><span className="text-[15px] text-[#477755]">▤</span></div><p className="mt-3 text-[29px] font-semibold tracking-[-.05em]">{loading ? "—" : summary.sources}</p><p className="mt-1 text-[10px] text-muted-foreground">Documents available to Citable</p></div>
        <div className="surface p-4 sm:p-5"><div className="flex items-center justify-between"><span className="text-[11px] font-medium text-muted-foreground">Open knowledge gaps</span><span className="text-[15px] text-[#a17a34]">◌</span></div><p className="mt-3 text-[29px] font-semibold tracking-[-.05em]">{loading ? "—" : summary.gaps}</p><p className="mt-1 text-[10px] text-muted-foreground">Questions needing better documentation</p></div>
        <div className="surface p-4 sm:p-5"><div className="flex items-center justify-between"><span className="text-[11px] font-medium text-muted-foreground">Website chat</span><span className="text-[15px] text-[#477755]">⌘</span></div><p className="mt-3 text-[17px] font-semibold tracking-[-.03em]">{loading ? "Checking…" : summary.widgetReady ? "Ready to install" : "Not set up"}</p><p className="mt-1 text-[10px] text-muted-foreground">{summary.widgetReady ? "Your embed code is available" : "Connect your website when you are ready"}</p></div>
      </section>
      <section><div className="mb-4 flex items-end justify-between"><div><p className="eyebrow mb-1">GET THINGS DONE</p><h2 className="section-heading">What would you like to do?</h2></div><span className="hidden text-[10px] text-muted-foreground sm:block">Your main workspace tools</span></div><div className="grid gap-3 lg:grid-cols-3">{actions.map((action,index)=><Link key={action.href} href={action.href} className="group surface flex min-h-[168px] flex-col justify-between p-5 transition-colors hover:border-[#b8cdbd] hover:bg-[#fcfdfc] dark:hover:bg-white/[.025]"><div className="flex items-center justify-between"><span className="grid h-9 w-9 place-items-center rounded-lg bg-[#edf4ef] text-[17px] text-[#286141] dark:bg-[#20392a] dark:text-[#bfe4cb]">{action.icon}</span><span className="text-[10px] text-[#a0aaa3]">0{index+1}</span></div><div className="mt-6"><h3 className="text-[13px] font-semibold tracking-[-.02em]">{action.title}</h3><p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">{action.description}</p><p className="mt-4 text-[11px] font-semibold text-[#31704a]">{action.label} <span className="inline-block transition-transform group-hover:translate-x-1">→</span></p></div></Link>)}</div></section>
      <section className="grid gap-3 lg:grid-cols-[1.2fr_.8fr]"><div className="surface p-5 sm:p-6"><p className="eyebrow mb-2">THE CITABLE DIFFERENCE</p><h2 className="text-[17px] font-semibold tracking-[-.03em]">An answer is only useful when you can verify it.</h2><p className="mt-2 max-w-2xl text-[12px] leading-6 text-muted-foreground">Citable connects every answer to the source material behind it. When your documents do not contain enough evidence, it records the question as a knowledge gap instead of guessing.</p></div><Link href="/dashboard/gaps" className="surface flex items-center justify-between gap-4 p-5 transition-colors hover:border-[#b8cdbd]"><div><p className="eyebrow mb-2">KEEP IMPROVING</p><h3 className="text-[13px] font-semibold">Review unanswered questions</h3><p className="mt-1 text-[11px] text-muted-foreground">Turn gaps into approved documentation.</p></div><span className="text-xl text-[#39734e]">→</span></Link></section>
    </>}
  </div>;
}

