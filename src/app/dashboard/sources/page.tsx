"use client";
import { useCallback, useEffect, useState } from "react";
import { getStoredWorkspace, workspaceHeaders } from "@/lib/workspace-client";
import { WorkspaceGate } from "@/components/workspace-gate";
import { useRef } from "react";
import { uploadHooks } from "@upstash/blob/react";
import type { SourceUploads } from "@/app/api/source-uploads/route";

type Source = { id: string; title: string; kind: string; addedAt: string; status: string; errorCode?: string | null; errorMessage?: string | null; canonicalUrl?: string | null; processedAt?: string | null };
const formats = [{ value: "url", label: "Website" }, { value: "pdf", label: "Files" }, { value: "md", label: "Markdown" }, { value: "draft", label: "Text" }];
const { useUpload } = uploadHooks<SourceUploads>({ endpoint: "/api/source-uploads" });

export default function SourcesPage() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [kind, setKind] = useState("url");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [retryingSourceId, setRetryingSourceId] = useState<string | null>(null);
  const [deletingSourceId, setDeletingSourceId] = useState<string | null>(null);
  const batchRef = useRef({ total: 0, finished: 0, failed: 0 });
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
      setSources(Array.isArray(data.sources) ? [...data.sources].sort((a: Source, b: Source) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime()) : []);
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
    concurrency: 3,
    onDone: (upload) => {
      batchRef.current.finished += 1;
      if (batchRef.current.finished >= batchRef.current.total) {
        const { total, failed } = batchRef.current;
        setSuccess(`${total - failed} of ${total} ${total === 1 ? "file was" : "files were"} uploaded. Citable is processing them; each will become available when its status changes to Ready.`);
        setTitle("");
        setSelectedFiles([]);
        setLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
        void fetchSources();
      }
    },
    onError: (upload) => {
      batchRef.current.failed += 1;
      batchRef.current.finished += 1;
      setError(upload.error.message || "One or more files could not be uploaded.");
      if (batchRef.current.finished >= batchRef.current.total) {
        const { total, failed } = batchRef.current;
        setSuccess(`${total - failed} of ${total} ${total === 1 ? "file was" : "files were"} uploaded${failed ? `; ${failed} failed` : ""}. Check each file's status below.`);
        setLoading(false);
        void fetchSources();
      }
    },
  });

  async function removeSource(source: Source) {
    if (!window.confirm(`Remove "${source.title}" from this workspace? Its indexed content will no longer be available to the assistant.`)) return;
    setDeletingSourceId(source.id);
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`/api/sources/${encodeURIComponent(source.id)}?workspaceId=${encodeURIComponent(workspaceId)}`, {
        method: "DELETE",
        headers: workspaceHeaders(),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error?.message || "Could not remove this source.");
      setSources(current => current.filter(item => item.id !== source.id));
      setSelectedSourceId(current => current === source.id ? null : current);
      setSuccess(`${source.title} was removed from your sources.`);
      if (data.storageCleanupPending) setError("The source was removed from the knowledge base, but its stored file could not be deleted. Please contact support.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove this source.");
    } finally {
      setDeletingSourceId(null);
    }
  }

  async function addSource(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setError(""); setSuccess("");
    if (kind === "pdf" && selectedFiles.length === 0) { setError("Choose at least one file to continue."); setLoading(false); return; }
    if (kind === "pdf" && selectedFiles.length > 10) { setError("Upload up to 10 files at a time."); setLoading(false); return; }
    if (kind === "pdf") {
      for (const selectedFile of selectedFiles) {
        const name = selectedFile.name.toLowerCase();
        const allowed = /\.(pdf|docx|pptx|xlsx|png|jpe?g|webp)$/.test(name);
        const maxBytes = name.endsWith(".pdf") ? 4 * 1024 * 1024 : 10 * 1024 * 1024;
        if (!allowed || selectedFile.size === 0 || selectedFile.size > maxBytes) {
          setError(selectedFile.size > maxBytes ? `${selectedFile.name} exceeds the ${name.endsWith(".pdf") ? "4 MB" : "10 MB"} limit.` : `${selectedFile.name} is not a supported file.`);
          setLoading(false);
          return;
        }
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
        batchRef.current = { total: selectedFiles.length, finished: 0, failed: 0 };
        const tasks = startFileUpload({ files: selectedFiles, input: { workspaceId, title: selectedFiles.length === 1 ? title.trim() || undefined : undefined } });
        if (!tasks.length) throw new Error("Choose at least one file to continue.");
        setLoading(true);
        return;
      }
      const response = await fetch("/api/sources", { method: "POST", headers: { "Content-Type": "application/json", ...workspaceHeaders() }, body: JSON.stringify({ workspaceId, title, kind, content }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error?.message || (response.status === 401 ? "Your session has expired. Sign in again." : "Could not import this source."));
      setSuccess(kind === "url"
        ? `${data.source.title} was queued. Citable is crawling up to 20 pages; the source will become available when it is Ready.`
        : `${data.source.title} was added to your knowledge base and is ready for answers.`);
      setTitle(""); setContent(""); setSelectedFiles([]);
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
          <div><label className="mb-2 block text-[10px] font-semibold text-muted-foreground">SOURCE TYPE</label><div className="grid grid-cols-2 gap-2">{formats.map(format=><button type="button" key={format.value} onClick={()=>{setKind(format.value);setContent("");setSelectedFiles([]);}} aria-pressed={kind===format.value} className={`min-h-11 rounded-xl border px-3 py-2 text-[12px] font-medium leading-tight transition ${kind===format.value?"border-[#9bbba4] bg-[#edf4ef] text-[#245b39] dark:border-[#426d50] dark:bg-[#20392a] dark:text-[#c9ecd4]":"border-border bg-background text-muted-foreground hover:bg-muted"}`}>{format.label}</button>)}</div></div>
          {(kind === "md" || kind === "draft" || kind === "pdf") && <div><label htmlFor="source-title" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">DOCUMENT TITLE {kind === "pdf" && <span className="font-normal">(optional)</span>}</label><input id="source-title" className="field" value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Refund and cancellation policy" maxLength={180}/></div>}
          {kind === "url" ? <div><label htmlFor="source-url" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">PUBLIC WEBPAGE URL</label><input id="source-url" className="field" type="url" inputMode="url" autoComplete="url" maxLength={2048} value={content} onChange={e=>setContent(e.target.value)} placeholder="https://yourcompany.com/help/refunds"/><p className="mt-2 text-[10px] leading-5 text-muted-foreground">Imports up to 20 public pages from this website. Citable discovers pages through the sitemap and internal links.</p></div> : kind === "pdf" ? <div><label htmlFor="source-file" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">DOCUMENT FILE</label><input ref={fileInputRef} id="source-file" className="field file:mr-3 file:rounded-md file:border-0 file:bg-[#edf4ef] file:px-3 file:py-1.5 file:text-[10px] file:font-semibold file:text-[#286141]" type="file" accept=".pdf,.docx,.pptx,.xlsx,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/png,image/jpeg,image/webp" multiple onChange={e=>{setSelectedFiles(Array.from(e.target.files || []));setError("");}}/><p className="mt-2 text-[10px] text-muted-foreground">Select up to 10 files. PDF up to 4 MB; DOCX, PPTX, XLSX, PNG, JPG or WebP up to 10 MB each. Files are processed separately, so one failure will not block the others. For multiple files, each filename becomes its title.</p>
            {selectedFiles.length > 0 && <p className="mt-2 text-[10px] text-muted-foreground">{selectedFiles.length} file{selectedFiles.length === 1 ? "" : "s"} selected</p>}{fileUploads.map(upload => <div key={upload.id} className="mt-3 rounded-md border border-border p-3"><div className="flex items-center justify-between gap-3 text-[10px]"><span className="truncate font-medium">{upload.file.name}</span><span className="text-muted-foreground">{upload.status === "done" ? "Uploaded" : upload.status === "error" ? "Failed" : `${upload.percent}%`}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${upload.percent}%` }}/></div>{upload.status === "error" && <div className="mt-2 flex items-center justify-between gap-2"><p className="text-[10px] text-rose-600">{upload.error.message}</p><button type="button" onClick={() => upload.retry()} className="shrink-0 text-[10px] font-semibold text-primary underline underline-offset-2">Retry upload</button></div>}</div>)}
          </div> : <div><label htmlFor="source-content" className="mb-1.5 block text-[10px] font-semibold text-muted-foreground">DOCUMENT CONTENT</label><textarea id="source-content" className="field min-h-40 resize-y" value={content} onChange={e=>setContent(e.target.value)} placeholder={kind === "md" ? "Paste Markdown content here…" : "Paste the answer or internal guidance…"}/><p className="mt-2 text-[10px] text-muted-foreground">Use clear headings and concise, accurate information.</p></div>}
          <button type="submit" disabled={loading || !workspaceId} className="action-link w-full disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Adding to your library…" : "Add to knowledge base →"}</button>
        </form></section>
        <section className="surface overflow-hidden"><div className="flex items-center justify-between border-b border-border px-5 py-4"><div><p className="text-[13px] font-semibold">Your documents</p><p className="mt-1 text-[11px] text-muted-foreground">Newest submissions appear first. Processing documents become available when their status changes to Ready.</p></div><button onClick={()=>void fetchSources()} disabled={listLoading} className="rounded-md border border-border px-2.5 py-1.5 text-[10px] font-semibold text-muted-foreground hover:bg-muted disabled:opacity-50">{listLoading ? "Loading…" : "Refresh ↻"}</button></div>
          {listError ? <div className="px-5 py-10 text-center"><p role="alert" className="text-xs text-rose-600">{listError}</p><button onClick={()=>void fetchSources()} className="mt-3 text-xs font-semibold text-primary underline underline-offset-2">Try again</button></div> : listLoading ? <div role="status" className="px-5 py-12 text-center text-xs text-muted-foreground">Loading your documents…</div> : sources.length === 0 ? <div className="px-5 py-14 text-center"><span className="mx-auto grid h-10 w-10 place-items-center rounded-lg bg-[#edf4ef] text-[18px] text-[#286141] dark:bg-[#20392a] dark:text-[#bfe4cb]">▤</span><p className="mt-4 text-[12px] font-semibold">Your library is empty</p><p className="mx-auto mt-1 max-w-xs text-[11px] leading-5 text-muted-foreground">Add a help article, policy, FAQ, or guide. Citable will make it searchable.</p></div> : <div className="divide-y divide-border">{sources.map(source=><div key={source.id} className="border-b border-border last:border-b-0"><button type="button" aria-expanded={selectedSourceId === source.id} onClick={()=>setSelectedSourceId(current=>current === source.id ? null : source.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#f0f3f1] text-[10px] font-bold uppercase text-[#617168] dark:bg-white/[.06] dark:text-[#b7c4bb]">{(source.kind === "url" || source.kind === "website") ? "↗" : source.kind === "pdf" ? "PDF" : source.kind === "docx" ? "DOCX" : source.kind === "image" ? "IMG" : source.kind === "file" ? "FILE" : "MD"}</span><span className="min-w-0 flex-1"><span className="block truncate text-[12px] font-semibold">{source.title}</span><span className="mt-1 block text-[10px] text-muted-foreground">{(source.kind === "website" ? "WEBSITE" : source.kind.toUpperCase())} · {new Date(source.addedAt).toLocaleDateString()}</span></span><span aria-label={`Import status: ${source.status}`} className={`shrink-0 rounded-md px-2 py-1 text-[9px] font-semibold ${source.status === "ready" ? "bg-[#edf4ef] text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]" : source.status === "failed" ? "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300" : "bg-[#f4f1e9] text-[#8a713f] dark:bg-[#39301f] dark:text-[#d6c18f]"}`}>{source.status === "ready" ? "Ready" : source.status === "failed" ? "Needs attention" : "Processing"}</span><span aria-hidden="true" className="text-muted-foreground">{selectedSourceId === source.id ? "⌃" : "⌄"}</span></button>{selectedSourceId === source.id && <div className="space-y-3 border-t border-border bg-muted/20 px-5 py-4"><div className="grid grid-cols-2 gap-3 text-[10px]"><div><p className="text-muted-foreground">Status</p><p className="mt-1 font-semibold capitalize">{source.status}</p></div><div><p className="text-muted-foreground">Added</p><p className="mt-1 font-semibold">{new Date(source.addedAt).toLocaleString()}</p></div></div>{source.canonicalUrl && <div><p className="text-[10px] text-muted-foreground">Website</p><a className="mt-1 block break-all text-[10px] font-medium text-primary underline" href={source.canonicalUrl} target="_blank" rel="noreferrer">{source.canonicalUrl}</a></div>}{source.status === "failed" && <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] leading-5 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300">{source.errorMessage || "Citable could not process this source. Check the file or public URL and try again."}</div>}{source.status === "failed" && <button type="button" disabled={retryingSourceId === source.id} onClick={async()=>{setRetryingSourceId(source.id);setError("");try{const response=await fetch(`/api/sources/${source.id}/retry?workspaceId=${encodeURIComponent(workspaceId)}`,{method:"POST",headers:workspaceHeaders()});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error?.message || "Could not retry this source.");setSuccess(`${source.title} was queued for processing again.`);await fetchSources();}catch(err){setError(err instanceof Error?err.message:"Could not retry this source.");}finally{setRetryingSourceId(null);}}} className="rounded-md border border-border px-3 py-2 text-[10px] font-semibold text-primary hover:bg-background disabled:opacity-50">{retryingSourceId === source.id ? "Retrying…" : "Retry processing"}</button>}<div className="flex justify-end border-t border-border pt-3"><button type="button" onClick={() => void removeSource(source)} disabled={deletingSourceId === source.id} className="rounded-md border border-rose-200 px-3 py-2 text-[10px] font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/30">{deletingSourceId === source.id ? "Removing…" : "Remove source"}</button></div></div>}</div>)}</div>}
        </section>
      </div>
    </>}
  </div>;
}
