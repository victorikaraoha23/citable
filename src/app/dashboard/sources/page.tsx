"use client";
import { useCallback, useEffect, useState } from "react";
import { getStoredWorkspace, workspaceHeaders } from "@/lib/workspace-client";
import { WorkspaceGate } from "@/components/workspace-gate";
import { useRef } from "react";
import { uploadHooks } from "@upstash/blob/react";
import type { SourceUploads } from "@/app/api/source-uploads/route";

type Source = { id: string; title: string; kind: string; addedAt: string; status: string };
const formats = [{ value: "url", label: "Website (up to 20 pages)" }, { value: "pdf", label: "File (PDF, Word, PowerPoint, Excel, image)" }, { value: "md", label: "Markdown" }, { value: "draft", label: "Text" }];
const { useUpload } = uploadHooks<SourceUploads>({ endpoint: "/api/source-uploads" });

export default function SourcesPage() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [kind, setKind] = useState("url");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setWorkspaceId(getStoredWorkspace()?.id || ""); }, []);
  const fetchSources = useCallback(async () => {
    if (!workspaceId) { setSources([]); setListLoading(false); return; }
    setListLoading(true);
    setListError("");
    try {
      const response = await fetch(`/api/sources?workspaceId=${encodeURIComponent(workspaceId)}`, { headers: workspaceHeaders(), cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error?.message || (response.status === 401 ? "Your session has expired. Sign in again." : "Could not load your sources."));
      setSources(Array.isArray(data.sources) ? data.sources : []);
    } catch (err) { setListError(err instanceof Error ? err.message : "Could not load your sources."); }
    finally { setListLoading(false); }
  }, [workspaceId]);
  useEffect(() => { void fetchSources(); }, [fetchSources]);
  useEffect(() => {
    if (!sources.some((source) => source.status === "queued" || source.status === "processing")) return;
    const interval = window.setInterval(() => void fetchSources(), 5000);
    return () => window.clearInterval(interval);
  }, [sources, fetchSources]);

  const { start: startFileUpload, uploads: fileUploads } = useUpload("source", {
    onDone: (upload) => {
      const result = upload.blob.data;
      setSuccess(`${result.title} was uploaded. Citable is processing it and it will become available when the status changes to Ready.`);
      setTitle("");
      setSelectedFile(null);
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      void fetchSources();
    },
    onError: (upload) => {
      setError(upload.error.message || "Could not upload this file.");
      setLoading(false);
    },
  });

  async function addSource(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setError(""); setSuccess("");
    if (kind === "pdf" && !selectedFile) { setError("Choose a file to continue."); setLoading(false); return; }
    if (kind === "pdf" && selectedFile) {
      const name = selectedFile.name.toLowerCase();
      const allowed = /\.(pdf|docx|pptx|xlsx|png|jpe?g|webp)$/.test(name);
      const maxBytes = name.endsWith(".pdf") ? 4 * 1024 * 1024 : 10 * 1024 * 1024;
      if (!allowed || selectedFile.size === 0 || selectedFile.size > maxBytes) {
        setError(selectedFile.size > maxBytes ? `This file exceeds the ${name.endsWith(".pdf") ? "4 MB" : "10 MB"} limit.` : "Choose a valid PDF, DOCX, PPTX, XLSX, PNG, JPEG or WebP file.");
        setLoading(false);
        return;
      }
    }
    if (kind === "url") {
      try { const parsed = new URL(content.trim()); if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error(); }
      catch { setError("Enter a valid public webpage URL beginning with https:// or http://."); setLoading(false); return; }
    }
    if (kind !== "pdf" && new TextEncoder().encode(content).length > 2_000_000) { setError("This document is too large. Keep text under 2 MB."); setLoading(false); return; }
    if (kind !== "pdf" && !content.trim()) { setError(kind === "url" ? "Enter a website URL." : "Paste the document content."); setLoading(false); return; }
    if ((kind === "md" || kind === "draft") && !title.trim()) { setError("Add a title for this document."); setLoading(false); return; }
    try {
      if (kind === "pdf") {
        const task = startFileUpload({ file: selectedFile, input: { workspaceId, title: title.trim() || undefined } });
        if (!task) throw new Error("Choose a file to continue.");
        setLoading(true);
        return;
      }
      const response = await fetch("/api/sources", { method: "POST", headers: { "Content-Type": "application/json", ...workspaceHeaders() }, body: JSON.stringify({ workspaceId, title, kind, content }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error?.message || (response.status === 401 ? "Your session has expired. Sign in again." : "Could not import this source."));
      setSuccess(kind === "url"
        ? `${data.source.title} was queued. Citable is crawling up to 20 pages; the source will become available when it is Ready.`
        : `${data.source.title} was added to your knowledge base and is ready for answers.`);
      setTitle(""); setContent(""); setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await fetchSources();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not import this source."); setLoading(false); }
    finally { if (kind !== "pdf") setLoading(false); }
  }

  return <div className="space-y-6">
    <div className="page-header mb-0"><div><p className="eyebrow mb-2">KNOWLEDGE LIBRARY</p><h1 className="page-title">Sources</h1><p className="page-subtitle">Add the documents Citable should use when answering questions. Keep your information in one place.</p></div>{workspaceId && <span className="rounded-md border border-border bg-card px-3 py-2 text-[11px] font-medium text-muted-foreground">{sources.length} {sources.length === 1 ? "source" : "sources"}</span>}</div>
    {!workspaceId ? <WorkspaceGate description="Create a workspace to collect your help articles, policies, FAQs, and guides in one searchable library." /> : <>
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[11px] text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300">{error}</div>}
      {success && <div role="status" className="rounded-lg border border-[#d6e7da] bg-[#f1f8f2] px-4 py-3 text-[11px] text-[#286141] dark:border-[#31533d] dark:bg-[#1c3023] dark:text-[#c5e6ce]">{success}</div>}
      <div className="grid items-start gap-5 lg:grid-cols-[.9fr_1.1fr]">
        <section className="surface overflow-hidden"><div className="border-b border-border px-5 py-4"><p className="text-[13px] font-semibold">Add a source</p><p className="mt-1 text-[11px] text-muted-foreground">Choose the format that matches your document.</p></div><form onSubmit={addSource} className="space-y-4 p-5">
          <div><label className="mb-2 block text-[10px] font-semibold text-muted-foreground">SOURCE TYPE</label><div className="grid grid-cols-2 gap-2">{formats.map(format=><button type="button" key={format.value} onClick={()=>{setKind(format.value);setContent("");setSelectedFile(null);}} className={`h-9 rounded-md border px-3 text-[11px] font-medium transition ${kind===format.value?"border-[#9bbba4] bg-[#edf4ef] text-[#245b39] dark:border-[#426d50] dark:bg-[#20392a] dark:text-[#c9ecd4]":"border-border bg-background text-muted-foreground hover:bg-muted"}`}>{format.label}</button>)}</div></div>
          {(kind === "md" || kind === "draft" || kind === "pdf") && <div><label htmlFor="source-title" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">DOCUMENT TITLE {kind === "pdf" && <span className="font-normal">(optional)</span>}</label><input id="source-title" className="field" value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Refund and cancellation policy" maxLength={180}/></div>}
          {kind === "url" ? <div><label htmlFor="source-url" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">PUBLIC WEBPAGE URL</label><input id="source-url" className="field" type="url" inputMode="url" autoComplete="url" maxLength={2048} value={content} onChange={e=>setContent(e.target.value)} placeholder="https://yourcompany.com/help/refunds"/><p className="mt-2 text-[10px] leading-5 text-muted-foreground">Imports up to 20 public pages from this website. Citable discovers pages through the sitemap and internal links.</p></div> : kind === "pdf" ? <div><label htmlFor="source-file" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">DOCUMENT FILE</label><input ref={fileInputRef} id="source-file" className="field file:mr-3 file:rounded-md file:border-0 file:bg-[#edf4ef] file:px-3 file:py-1.5 file:text-[10px] file:font-semibold file:text-[#286141]" type="file" accept=".pdf,.docx,.pptx,.xlsx,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/png,image/jpeg,image/webp" onChange={e=>{setSelectedFile(e.target.files?.[0] || null);setError("");}}/><p className="mt-2 text-[10px] text-muted-foreground">PDF (4 MB), Word DOCX, PowerPoint PPTX, Excel XLSX or image (10 MB). PPTX and XLSX are parsed locally. Images use local OCR.</p>
            {fileUploads.map(upload => <div key={upload.id} className="mt-3 rounded-md border border-border p-3"><div className="flex items-center justify-between gap-3 text-[10px]"><span className="truncate font-medium">{upload.file.name}</span><span className="text-muted-foreground">{upload.status === "done" ? "Uploaded" : upload.status === "error" ? "Failed" : `${upload.percent}%`}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${upload.percent}%` }}/></div>{upload.status === "error" && <div className="mt-2 flex items-center justify-between gap-2"><p className="text-[10px] text-rose-600">{upload.error.message}</p><button type="button" onClick={() => upload.retry()} className="shrink-0 text-[10px] font-semibold text-primary underline underline-offset-2">Retry upload</button></div>}</div>)}
          </div> : <div><label htmlFor="source-content" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">DOCUMENT CONTENT</label><textarea id="source-content" className="field min-h-40 resize-y" value={content} onChange={e=>setContent(e.target.value)} placeholder={kind === "md" ? "Paste Markdown content here…" : "Paste the answer or internal guidance…"}/><p className="mt-2 text-[10px] text-muted-foreground">Use clear headings and concise, accurate information.</p></div>}
          <button type="submit" disabled={loading || !workspaceId} className="action-link w-full disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Adding to your library…" : "Add to knowledge base →"}</button>
        </form></section>
        <section className="surface overflow-hidden"><div className="flex items-center justify-between border-b border-border px-5 py-4"><div><p className="text-[13px] font-semibold">Your documents</p><p className="mt-1 text-[11px] text-muted-foreground">Only documents marked Ready are used to answer questions.</p></div><button onClick={()=>void fetchSources()} disabled={listLoading} className="rounded-md border border-border px-2.5 py-1.5 text-[10px] font-semibold text-muted-foreground hover:bg-muted disabled:opacity-50">{listLoading ? "Loading…" : "Refresh ↻"}</button></div>
          {listError ? <div className="px-5 py-10 text-center"><p role="alert" className="text-xs text-rose-600">{listError}</p><button onClick={()=>void fetchSources()} className="mt-3 text-xs font-semibold text-primary underline underline-offset-2">Try again</button></div> : listLoading ? <div role="status" className="px-5 py-12 text-center text-xs text-muted-foreground">Loading your documents…</div> : sources.length === 0 ? <div className="px-5 py-14 text-center"><span className="mx-auto grid h-10 w-10 place-items-center rounded-lg bg-[#edf4ef] text-[18px] text-[#286141] dark:bg-[#20392a] dark:text-[#bfe4cb]">▤</span><p className="mt-4 text-[12px] font-semibold">Your library is empty</p><p className="mx-auto mt-1 max-w-xs text-[11px] leading-5 text-muted-foreground">Add a help article, policy, FAQ, or guide. Citable will make it searchable.</p></div> : <div className="divide-y divide-border">{sources.map(source=><div key={source.id} className="flex items-center gap-3 px-5 py-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#f0f3f1] text-[10px] font-bold uppercase text-[#617168] dark:bg-white/[.06] dark:text-[#b7c4bb]">{(source.kind === "url" || source.kind === "website") ? "↗" : source.kind === "pdf" ? "PDF" : source.kind === "docx" ? "DOCX" : source.kind === "image" ? "IMG" : source.kind === "file" ? "FILE" : "MD"}</span><div className="min-w-0 flex-1"><p className="truncate text-[12px] font-semibold">{source.title}</p><p className="mt-1 text-[10px] text-muted-foreground">{(source.kind === "website" ? "WEBSITE" : source.kind.toUpperCase())} · {new Date(source.addedAt).toLocaleDateString()}</p></div><span aria-label={`Import status: ${source.status}`} className={`rounded-md px-2 py-1 text-[9px] font-semibold ${source.status === "ready" ? "bg-[#edf4ef] text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]" : source.status === "failed" ? "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300" : "bg-[#f4f1e9] text-[#8a713f] dark:bg-[#39301f] dark:text-[#d6c18f]"}`}>{source.status === "ready" ? "Ready" : source.status === "failed" ? "Needs attention" : "Processing"}</span></div>)}</div>}
        </section>
      </div>
    </>}
  </div>;
}
