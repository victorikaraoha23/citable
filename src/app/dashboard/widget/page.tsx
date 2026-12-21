"use client";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { workspaceHeaders } from "@/lib/workspace-client";

type WidgetConfig = { widgetKey: string | null; allowedOrigins: string[] };

export default function WidgetSettingsPage() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [originText, setOriginText] = useState("");
  const [config, setConfig] = useState<WidgetConfig>({ widgetKey: null, allowedOrigins: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const embedCode = useMemo(() => config.widgetKey ? `<script src="${typeof window !== "undefined" ? window.location.origin : "https://citable-eosin.vercel.app"}/widget.js" data-key="${config.widgetKey}" defer></script>` : "", [config.widgetKey]);

  useEffect(() => {
    const id = localStorage.getItem("citable_workspace") || "";
    setWorkspaceId(id);
    if (!id) { setLoading(false); return; }
    fetch(`/api/widget/config?workspaceId=${encodeURIComponent(id)}`, { headers: workspaceHeaders() })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error?.message || "Could not load widget settings."); setConfig(data); setOriginText((data.allowedOrigins || []).join("\n")); })
      .catch(err => setError(err instanceof Error ? err.message : "Could not load widget settings."))
      .finally(() => setLoading(false));
  }, []);

  async function save(rotate = false) {
    setSaving(true); setError(""); setNotice("");
    try {
      const allowedOrigins = originText.split(/[\n,]/).map(value => value.trim()).filter(Boolean);
      const response = await fetch("/api/widget/config", { method: "POST", headers: { "Content-Type": "application/json", ...workspaceHeaders() }, body: JSON.stringify({ workspaceId, allowedOrigins, rotate }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Could not save widget settings.");
      setConfig(data); setOriginText(data.allowedOrigins.join("\n")); setNotice(rotate ? "Widget key rotated. Replace the old embed code on your website." : "Widget settings saved.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save widget settings."); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="surface p-6 text-sm text-muted-foreground">Loading widget settings…</div>;
  if (!workspaceId) return <div className="surface p-6"><h2 className="font-semibold">Create a workspace first</h2><p className="mt-2 text-sm text-muted-foreground">Connect a workspace before setting up your website chat.</p></div>;

  return <div className="mx-auto max-w-3xl space-y-6">
    <section><div className="eyebrow mb-2">Website integration</div><h1 className="text-3xl font-semibold tracking-[-.04em]">Add Citable to your website</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Let visitors ask questions using the documents in this workspace. The public widget can only answer questions; it cannot read or change your workspace settings.</p></section>
    <section className="surface space-y-4 p-5 md:p-6">
      <div><h2 className="text-sm font-semibold">1. Allow your website</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Enter the exact website origin where the chat will appear. Include the protocol, and do not add a page path. You can add up to 10 origins, one per line.</p></div>
      <textarea className="field min-h-28 w-full rounded-xl border border-border bg-background p-3 text-sm" value={originText} onChange={e => setOriginText(e.target.value)} placeholder={'https://example.com\nhttps://www.example.com'} aria-label="Allowed website origins" />
      <div className="flex flex-wrap gap-2"><Button disabled={saving || !originText.trim()} onClick={() => save(false)}>{saving ? "Saving…" : config.widgetKey ? "Save website access" : "Enable website chat"}</Button>{config.widgetKey && <Button variant="outline" disabled={saving} onClick={() => { if (window.confirm("Rotate the public widget key? Your existing website embed will stop working.")) void save(true); }}>Rotate widget key</Button>}</div>
      {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}{notice && <p role="status" className="text-xs text-emerald-700">{notice}</p>}
    </section>
    {config.widgetKey && <section className="surface space-y-4 p-5 md:p-6">
      <div><h2 className="text-sm font-semibold">2. Add the chat to your website</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Paste this code just before the closing <code>&lt;/body&gt;</code> tag in your website. The key shown here is a public widget identifier, not your private workspace key.</p></div>
      <pre className="overflow-x-auto rounded-xl bg-[#17251f] p-4 text-xs leading-6 text-[#d7f2df]"><code>{embedCode}</code></pre>
      <Button variant="outline" onClick={() => { void navigator.clipboard.writeText(embedCode).then(() => setNotice("Embed code copied."), () => setError("Could not copy automatically. Select and copy the code above.")); }}>Copy embed code</Button>
      <p className="text-xs leading-5 text-muted-foreground">Questions from the website use the same 100-question daily workspace limit as dashboard chat. The allowed-origin check is browser protection, not user authentication; the widget intentionally exposes only public, source-backed answers.</p>
    </section>}
  </div>;
}
