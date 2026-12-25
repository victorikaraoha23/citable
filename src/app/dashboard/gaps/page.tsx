"use client";
import { getStoredWorkspace, workspaceHeaders } from "@/lib/workspace-client";
import { WorkspaceGate } from "@/components/workspace-gate";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface DraftView { title: string; body: string; notes: string }
interface Gap {
  id: string;
  questionText: string;
  answerText: string;
  confidence: number;
  reason: string;
  status: string;
  draftId: string | null;
  draft: DraftView | null;
}

export default function GapsPage() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [gaps, setGaps] = useState<Gap[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Record<string, DraftView>>({});
  const [reanswered, setReanswered] = useState<{ question: string; answer: string; covered: boolean; citations: Array<{ sourceTitle?: string; quote?: string }> } | null>(null);

  useEffect(() => {
    setWorkspaceId(getStoredWorkspace()?.id || "");
  }, []);

  const fetchGaps = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/gaps?workspaceId=${encodeURIComponent(workspaceId)}`, { headers: workspaceHeaders() });
      if (!res.ok) throw new Error("Failed to load gaps");
      const data = await res.json();
      const next: Gap[] = data.gaps || [];
      setGaps(next);
      setEditing(Object.fromEntries(next.filter((g) => g.draft).map((g) => [g.id, g.draft!])));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load gaps");
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => { if (workspaceId) void fetchGaps(); }, [workspaceId, fetchGaps]);

  const generateDraft = async (gapId: string) => {
    setBusyId(gapId); setError("");
    try {
      const res = await fetch(`/api/gaps/${gapId}/draft`, {
        method: "POST", headers: { "Content-Type": "application/json", ...workspaceHeaders() },
        body: JSON.stringify({ workspaceId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Could not generate a draft");
      await fetchGaps();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate a draft");
    } finally { setBusyId(""); }
  };

  const saveDraft = async (gap: Gap) => {
    const value = editing[gap.id];
    if (!value || !gap.draftId) return;
    setBusyId(gap.id); setError("");
    try {
      const res = await fetch(`/api/drafts/${gap.draftId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json", ...workspaceHeaders() },
        body: JSON.stringify({ workspaceId, ...value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Could not save draft");
      await fetchGaps();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save draft");
    } finally { setBusyId(""); }
  };

  const approveDraft = async (gap: Gap) => {
    if (!gap.draftId) return;
    setBusyId(gap.id); setError("");
    try {
      const current = editing[gap.id] || gap.draft;
      if (!current) throw new Error("Draft content is missing");
      const saveRes = await fetch(`/api/drafts/${gap.draftId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json", ...workspaceHeaders() },
        body: JSON.stringify({ workspaceId, ...current }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok) throw new Error(saveData.error?.message || "Could not save draft changes");
      const res = await fetch("/api/drafts/approve", {
        method: "POST", headers: { "Content-Type": "application/json", ...workspaceHeaders() },
        body: JSON.stringify({ draftId: gap.draftId, workspaceId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Could not approve draft");
      setReanswered({ question: gap.questionText, answer: data.reanswer?.answer || "The answer was added to knowledge, but Citable could not generate a fresh response. Ask the question again in Ask Citable.", covered: Boolean(data.reanswer?.covered), citations: data.reanswer?.citations || [] });
      await fetchGaps();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not approve draft");
    } finally { setBusyId(""); }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <div className="page-header mb-0"><div><p className="eyebrow mb-2">IMPROVE YOUR KNOWLEDGE</p><h1 className="page-title">Knowledge gaps</h1><p className="page-subtitle">Questions your sources could not answer with enough evidence. The confidence score reflects how certain Citable is about that evidence assessment—not the probability that a suggested answer is correct.</p></div></div>

      {!workspaceId ? <WorkspaceGate description="Knowledge gaps are created when Citable cannot find enough evidence to answer a question. Create a workspace and start asking." /> : (
        <>
          {error && <Card><CardContent className="p-4"><p className="text-sm text-rose-600">{error}</p></CardContent></Card>}
          {reanswered && <Card className="border-primary/30"><CardContent className="space-y-3 p-5">
            <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Original question re-answered</p><p className="mt-1 font-medium">{reanswered.question}</p></div>
            <p className="whitespace-pre-wrap text-sm leading-6">{reanswered.answer}</p>
            {reanswered.citations.length > 0 && <div className="border-t border-border pt-3"><p className="mb-2 text-xs font-semibold text-muted-foreground">Sources used</p>{reanswered.citations.map((citation, index) => <div key={`${citation.sourceTitle || "source"}-${index}`} className="mb-2 rounded-lg bg-muted/50 p-3 text-xs"><p className="font-semibold">{citation.sourceTitle || "Approved knowledge"}</p>{citation.quote && <p className="mt-1 text-muted-foreground">“{citation.quote}”</p>}</div>)}</div>}
          </CardContent></Card>}
          {loading ? <p className="py-8 text-center text-sm text-muted-foreground">Loading gaps…</p> :
            gaps.length === 0 ? <Card><CardContent className="p-8 text-center">
              <p className="font-medium">No open knowledge gaps</p>
              <p className="mt-1 text-sm text-muted-foreground">Questions the bot cannot answer will appear here.</p>
            </CardContent></Card> :
            <div className="space-y-4">
              {gaps.map((g) => {
                const value = editing[g.id] || g.draft || { title: "", body: "", notes: "" };
                return <Card key={g.id} className="overflow-hidden"><CardContent className="space-y-4 p-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <Badge className="w-fit" variant={g.reason === "not_covered" ? "destructive" : "secondary"}>{g.reason.replaceAll("_", " ")}</Badge>
                    <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:min-w-48">
                      <div className="flex items-center justify-between gap-3 text-xs sm:justify-start">
                        <span className="text-muted-foreground">Gap confidence</span>
                        <span className="font-semibold tabular-nums text-foreground">{Math.max(0, Math.min(100, g.confidence))}%</span>
                      </div>
                      <div role="progressbar" aria-label="Gap assessment confidence" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0, Math.min(100, g.confidence))} className="h-2 w-full overflow-hidden rounded-full bg-muted sm:w-48">
                        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${Math.max(0, Math.min(100, g.confidence))}%` }} />
                      </div>
                    </div>
                    <Badge className="w-fit" variant="outline">{g.status}</Badge>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer question</p>
                    <p className="mt-1 font-medium">{g.questionText}</p>
                  </div>
                  {g.answerText && <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bot's original attempt</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm">{g.answerText}</p>
                  </div>}
                  {!g.draftId ? <Button disabled={busyId === g.id} onClick={() => generateDraft(g.id)}>
                    {busyId === g.id ? "Writing suggestion…" : "Generate suggested answer"}
                  </Button> : <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
                    <div>
                      <p className="text-sm font-semibold">Suggested documentation</p>
                      <p className="text-xs text-muted-foreground">Review and edit this answer. It will not be used by the bot until you approve it.</p>
                    </div>
                    <label className="block text-sm font-medium">Title
                      <input className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={value.title}
                        onChange={(e) => setEditing((prev) => ({ ...prev, [g.id]: { ...value, title: e.target.value } }))} />
                    </label>
                    <label className="block text-sm font-medium">Answer
                      <textarea className="mt-1 min-h-36 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={value.body}
                        onChange={(e) => setEditing((prev) => ({ ...prev, [g.id]: { ...value, body: e.target.value } }))} />
                    </label>
                    {value.notes && <p className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground"><strong>Review note:</strong> {value.notes}</p>}
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" disabled={busyId === g.id} onClick={() => saveDraft(g)}>
                        {busyId === g.id ? "Saving…" : "Save changes"}
                      </Button>
                      <Button disabled={busyId === g.id || !value.title.trim() || !value.body.trim()} onClick={() => approveDraft(g)}>
                        Approve and add to knowledge
                      </Button>
                      <Button variant="ghost" disabled={busyId === g.id} onClick={() => generateDraft(g.id)}>Regenerate</Button>
                    </div>
                  </div>}
                </CardContent></Card>;
              })}
            </div>}
        </>
      )}
    </div>
  );
}
