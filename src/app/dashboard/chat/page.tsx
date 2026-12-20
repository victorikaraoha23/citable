"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { workspaceHeaders } from "@/lib/workspace-client";

type Citation = { chunkId: string; sourceId: string; sourceTitle?: string; anchor?: string | null; quote: string };
type Gap = { id: string; reason: string; status: string };
type Message = { question: string; answer: string; citations: Citation[]; confidence: number; covered: boolean; gap: Gap | null };
const suggestions = ["What is our refund policy?", "How do I contact support?", "What are our business hours?"];

export default function ChatPage() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setWorkspaceId(localStorage.getItem("citable_workspace") || ""); }, []);

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    const currentQuestion = question.trim();
    if (!currentQuestion || loading || !workspaceId) return;
    setQuestion(""); setLoading(true); setError("");
    try {
      const response = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json", ...workspaceHeaders() }, body: JSON.stringify({ question: currentQuestion, workspaceId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Citable could not answer this question.");
      setMessages(current => [...current, { question: currentQuestion, answer: data.answer, citations: data.citations || [], confidence: data.confidence || 0, covered: data.covered ?? false, gap: data.gap || null }]);
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong. Please try again."); setQuestion(currentQuestion); }
    finally { setLoading(false); }
  }

  return <div className="mx-auto max-w-[920px] space-y-6">
    <div className="page-header mb-0"><div><p className="eyebrow mb-2">YOUR KNOWLEDGE ASSISTANT</p><h1 className="page-title">Ask Citable</h1><p className="page-subtitle">Ask a question. Get an answer linked to the documents that support it.</p></div><Link href="/dashboard/sources" className="secondary-link w-fit">Manage sources ↗</Link></div>
    {!workspaceId ? <div className="surface p-8 text-center"><h2 className="text-[15px] font-semibold">Create a workspace first</h2><p className="mx-auto mt-2 max-w-sm text-[12px] leading-5 text-muted-foreground">Your assistant needs a source library before it can answer questions.</p><Link href="/dashboard" className="action-link mt-5">Set up workspace →</Link></div> : <>
      <section className="surface overflow-hidden">
        {messages.length === 0 ? <div className="px-5 py-12 text-center sm:px-10 sm:py-16"><span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#edf4ef] text-[22px] text-[#286141] dark:bg-[#20392a] dark:text-[#bfe4cb]">⌕</span><h2 className="mt-5 text-[17px] font-semibold tracking-[-.03em]">What would you like to know?</h2><p className="mx-auto mt-2 max-w-md text-[12px] leading-5 text-muted-foreground">Citable searches your sources and shows the evidence behind each answer. If the answer is missing, it will tell you.</p><div className="mt-6 flex flex-wrap justify-center gap-2">{suggestions.map(item=><button key={item} onClick={()=>setQuestion(item)} className="rounded-lg border border-border bg-background px-3 py-2 text-[11px] font-medium text-muted-foreground transition hover:border-[#b8cdbd] hover:text-foreground">{item}</button>)}</div></div> : <div className="space-y-6 p-4 sm:p-6">{messages.map((message,index)=><article key={`${index}-${message.question}`} className="space-y-3"><div className="ml-auto max-w-[88%] rounded-xl bg-[#edf4ef] px-4 py-3 text-[12px] leading-6 text-[#263b2e] dark:bg-[#20392a] dark:text-[#e0eee4]"><p className="mb-1 text-[9px] font-semibold uppercase tracking-[.1em] text-[#60806a] dark:text-[#a5c8b0]">Your question</p>{message.question}</div><div className="max-w-[94%] rounded-xl border border-border bg-background px-4 py-4 sm:px-5"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-md bg-[#173c2c] text-[9px] font-bold text-white">c.</span><span className="text-[11px] font-semibold">Citable</span></div><span className={`rounded-md px-2 py-1 text-[9px] font-semibold ${message.covered ? "bg-[#edf4ef] text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]" : "bg-[#fbf3e5] text-[#916d2e] dark:bg-[#3a3020] dark:text-[#e2c68e]"}`}>{message.covered ? "Source-backed" : "Needs documentation"}</span></div><p className="whitespace-pre-wrap text-[12px] leading-6 text-foreground">{message.answer}</p>{message.citations.length > 0 && <div className="mt-4 border-t border-border pt-3"><p className="mb-2 text-[9px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Sources used</p><div className="space-y-2">{message.citations.map((citation,i)=><div key={`${citation.chunkId}-${i}`} className="rounded-lg border border-border bg-card p-3"><p className="text-[11px] font-semibold text-[#31704a] dark:text-[#b9dfc5]">{citation.sourceTitle || "Knowledge source"}</p>{citation.anchor && <p className="mt-0.5 text-[9px] text-muted-foreground">{citation.anchor}</p>}<p className="mt-2 text-[11px] leading-5 text-muted-foreground">“{citation.quote}”</p></div>)}</div></div>}{!message.covered && message.gap && <div className="mt-4 rounded-lg border border-[#eadfca] bg-[#fdf9f0] p-3 dark:border-[#77633f]/40 dark:bg-[#3a3020]/30"><p className="text-[10px] font-semibold text-[#87692f]">Knowledge gap recorded</p><p className="mt-1 text-[11px] leading-5 text-[#776747] dark:text-[#d4c49f]">Citable could not find enough evidence. Review this question and the suggested documentation in Knowledge gaps.</p><Link href="/dashboard/gaps" className="mt-2 inline-flex text-[10px] font-semibold text-[#87692f]">Review knowledge gap →</Link></div>}</div></article>)}</div>}
        <div className="border-t border-border bg-[#fafbfa] p-3 sm:p-4 dark:bg-white/[.02]"><form onSubmit={ask} className="flex items-center gap-2 rounded-lg border border-[#dfe5e1] bg-white p-1.5 focus-within:border-[#9dbba6] dark:border-white/10 dark:bg-[#111714]"><input value={question} onChange={event=>setQuestion(event.target.value)} placeholder="Ask a question about your documents…" disabled={loading} className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-[12px] outline-none placeholder:text-[#9aa49d]" aria-label="Ask a question"/><button type="submit" disabled={loading||!question.trim()} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md bg-[#173c2c] px-4 text-[11px] font-semibold text-white transition hover:bg-[#24543b] disabled:opacity-50">{loading ? "Searching…" : "Ask Citable ↗"}</button></form><div className="mt-2 flex items-center justify-between px-1 text-[9px] text-muted-foreground"><span>Answers are based on your connected sources.</span><span>{question.length}/2000</span></div>{error && <p role="alert" className="mt-2 px-1 text-[11px] text-rose-600">{error}</p>}</div>
      </section>
      {messages.length > 0 && <p className="text-center text-[10px] text-muted-foreground">Citable can make mistakes. Check the cited source before relying on an answer.</p>}
    </>}
  </div>;
}
