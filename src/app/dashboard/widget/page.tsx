"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { getStoredWorkspace, workspaceHeaders } from "@/lib/workspace-client";
import { WorkspaceGate } from "@/components/workspace-gate";

type WidgetAppearance = { primaryColor: string; panelColor: string; textColor: string; headerTitle: string; welcomeMessage: string; launcherLabel: string; headerImageUrl: string };
type WidgetConfig = { widgetKey: string | null; allowedOrigins: string[]; appearance: WidgetAppearance };
const defaultAppearance: WidgetAppearance = { primaryColor: "#173c2c", panelColor: "#ffffff", textColor: "#18231c", headerTitle: "Ask us anything", welcomeMessage: "Hi! Ask a question and I’ll look for an answer in our documentation.", launcherLabel: "Chat with us", headerImageUrl: "" };

export default function WidgetSettingsPage() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [originText, setOriginText] = useState("");
  const [config, setConfig] = useState<WidgetConfig>({ widgetKey: null, allowedOrigins: [], appearance: defaultAppearance });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const embedCode = useMemo(() => config.widgetKey ? `<script src="${typeof window !== "undefined" ? window.location.origin : "https://citable-eosin.vercel.app"}/widget.js" data-key="${config.widgetKey}" defer></script>` : "", [config.widgetKey]);

  useEffect(() => {
    const id = getStoredWorkspace()?.id || "";
    setWorkspaceId(id);
    if (!id) { setLoading(false); return; }
    fetch(`/api/widget/config?workspaceId=${encodeURIComponent(id)}`, { headers: workspaceHeaders() })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error?.message || "Could not load widget settings."); setConfig({ ...data, appearance: { ...defaultAppearance, ...(data.appearance || config.appearance || {}) } }); setOriginText((data.allowedOrigins || []).join("\n")); })
      .catch(err => setError(err instanceof Error ? err.message : "Could not load widget settings."))
      .finally(() => setLoading(false));
  }, []);

  async function save(rotate = false) {
    setSaving(true); setError(""); setNotice("");
    try {
      const allowedOrigins = originText.split(/[\n,]/).map(value => value.trim()).filter(Boolean);
      const response = await fetch("/api/widget/config", { method: "POST", headers: { "Content-Type": "application/json", ...workspaceHeaders() }, body: JSON.stringify({ workspaceId, allowedOrigins, rotate, appearance: config.appearance }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Could not save widget settings.");
      setConfig({ ...data, appearance: { ...defaultAppearance, ...(data.appearance || config.appearance || {}) } }); setOriginText(data.allowedOrigins.join("\n")); setNotice(rotate ? "Widget key rotated. Replace the old embed code on your website." : "Widget settings saved.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save widget settings."); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="surface p-6 text-sm text-muted-foreground">Loading widget settings…</div>;
  if (!workspaceId) return <WorkspaceGate description="Create a workspace and add approved documentation before configuring the chat widget for your website." />;

  return <div className="mx-auto max-w-3xl space-y-6">
    <section><div className="eyebrow mb-2">Website integration</div><h1 className="text-3xl font-semibold tracking-[-.04em]">Add Citable to your website</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Let visitors ask questions using the documents in this workspace. The public widget can only answer questions; it cannot read or change your workspace settings.</p></section>
    <section className="surface space-y-4 p-5 md:p-6">
      <div><h2 className="text-sm font-semibold">1. Allow your website</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Enter the exact website origin where the chat will appear. Include the protocol, and do not add a page path. You can add up to 10 origins, one per line.</p></div>
      <textarea className="field min-h-28 w-full rounded-xl border border-border bg-background p-3 text-sm" value={originText} onChange={e => setOriginText(e.target.value)} placeholder={'https://example.com\nhttps://www.example.com'} aria-label="Allowed website origins" />
      <div className="flex flex-wrap gap-2"><Button disabled={saving || !originText.trim()} onClick={() => save(false)}>{saving ? "Saving…" : config.widgetKey ? "Save website access" : "Enable website chat"}</Button>{config.widgetKey && <Button variant="outline" disabled={saving} onClick={() => { if (window.confirm("Rotate the public widget key? Your existing website embed will stop working.")) void save(true); }}>Rotate widget key</Button>}</div>
      {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}{notice && <p role="status" className="text-xs text-emerald-700">{notice}</p>}
    </section>
    {config.widgetKey && <section className="surface space-y-4 p-5 md:p-6">
      <div><h2 className="text-sm font-semibold">Customize the chat appearance</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Choose the widget colors, title, welcome message, launcher label, and optional header image. Changes apply to the embedded widget after saving.</p></div>
      <div className="grid gap-4 sm:grid-cols-3">
        {([["primaryColor","Header and launcher"],["panelColor","Chat background"],["textColor","Text"]] as const).map(([key,label]) => <label key={key} className="block text-xs font-medium">{label}<div className="mt-2 flex items-center gap-2"><input type="color" aria-label={label} value={config.appearance[key]} onChange={e => setConfig(current => ({ ...current, appearance: { ...current.appearance, [key]: e.target.value } }))} className="h-10 w-14 cursor-pointer rounded-md border border-border bg-background p-1" /><span className="font-mono text-[11px] text-muted-foreground">{config.appearance[key]}</span></div></label>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium">Widget title<input className="field mt-1" maxLength={80} value={config.appearance.headerTitle} onChange={e => setConfig(current => ({ ...current, appearance: { ...current.appearance, headerTitle: e.target.value } }))} /></label>
        <label className="block text-xs font-medium">Launcher label<input className="field mt-1" maxLength={40} value={config.appearance.launcherLabel} onChange={e => setConfig(current => ({ ...current, appearance: { ...current.appearance, launcherLabel: e.target.value } }))} /></label>
      </div>
      <label className="block text-xs font-medium">Welcome message<textarea className="field mt-1 min-h-20" maxLength={300} value={config.appearance.welcomeMessage} onChange={e => setConfig(current => ({ ...current, appearance: { ...current.appearance, welcomeMessage: e.target.value } }))} /></label>
      <label className="block text-xs font-medium">Header image URL <span className="font-normal text-muted-foreground">(optional, HTTPS image URL)</span><input className="field mt-1" type="url" placeholder="https://example.com/logo.png" value={config.appearance.headerImageUrl} onChange={e => setConfig(current => ({ ...current, appearance: { ...current.appearance, headerImageUrl: e.target.value } }))} /></label>
      <div className="rounded-xl border border-border p-3">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Live preview</p>
        <div className="ml-auto w-full max-w-[340px] overflow-hidden rounded-2xl border border-border shadow-lg" style={{ backgroundColor: config.appearance.panelColor, color: config.appearance.textColor }}>
          <div className="flex items-center gap-3 p-4 text-white" style={{ backgroundColor: config.appearance.primaryColor }}>
            {config.appearance.headerImageUrl && <Image src={config.appearance.headerImageUrl} alt="" width={36} height={36} unoptimized className="h-9 w-9 rounded-lg object-cover" />}
            <span className="text-sm font-semibold">{config.appearance.headerTitle || "Widget title"}</span>
          </div>
          <div className="min-h-24 p-3"><p className="max-w-[90%] rounded-xl border border-black/10 bg-black/[.04] p-3 text-xs leading-5">{config.appearance.welcomeMessage || "Your welcome message appears here."}</p></div>
          <div className="flex justify-end p-3"><span className="rounded-full px-4 py-2 text-xs font-semibold text-white" style={{ backgroundColor: config.appearance.primaryColor }}>{config.appearance.launcherLabel || "Chat with us"}</span></div>
        </div>
      </div>
      <Button disabled={saving} onClick={() => save(false)}>{saving ? "Saving…" : "Save appearance"}</Button>
    </section>}
    {config.widgetKey && <section className="surface space-y-4 p-5 md:p-6">
      <div><h2 className="text-sm font-semibold">2. Add the chat to your website</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Paste this code just before the closing <code>&lt;/body&gt;</code> tag in your website. The key shown here is a public widget identifier, not your secret workspace access key.</p></div>
      <pre className="overflow-x-auto rounded-xl bg-[#17251f] p-4 text-xs leading-6 text-[#d7f2df]"><code>{embedCode}</code></pre>
      <Button variant="outline" onClick={() => { void navigator.clipboard.writeText(embedCode).then(() => setNotice("Embed code copied."), () => setError("Could not copy automatically. Select and copy the code above.")); }}>Copy embed code</Button>
      <p className="text-xs leading-5 text-muted-foreground">Questions from the website use the same 100-question daily workspace limit as dashboard chat. The allowed-origin check is browser protection, not user authentication; the widget intentionally exposes only public, source-backed answers.</p>
    </section>}
  </div>;
}
