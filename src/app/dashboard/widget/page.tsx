"use client";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { getStoredWorkspace, workspaceHeaders } from "@/lib/workspace-client";
import { WorkspaceGate } from "@/components/workspace-gate";
import { isSameWebsiteOrigin, normalizeOrigin } from "@/lib/widget/origins";

type LauncherStyle = "bubble" | "support" | "robot" | "text" | "image";
type WidgetAppearance = { primaryColor: string; panelColor: string; textColor: string; headerTitle: string; welcomeMessage: string; launcherLabel: string; headerImageUrl: string; launcherStyle: LauncherStyle; launcherImageUrl: string };
type WidgetConfig = { widgetKey: string | null; allowedOrigins: string[]; appearance: WidgetAppearance };
const defaultAppearance: WidgetAppearance = { primaryColor: "#173c2c", panelColor: "#ffffff", textColor: "#18231c", headerTitle: "Ask us anything", welcomeMessage: "Hi! Ask a question and I’ll look for an answer in our documentation.", launcherLabel: "Chat with us", headerImageUrl: "", launcherStyle: "bubble", launcherImageUrl: "" };
const launcherOptions: { value: LauncherStyle; label: string; detail: string }[] = [
  { value: "bubble", label: "Chat bubble", detail: "Classic floating chat icon" },
  { value: "support", label: "Support", detail: "Customer support headset" },
  { value: "robot", label: "AI assistant", detail: "Friendly assistant avatar" },
  { value: "text", label: "Text button", detail: "Compact labeled button" },
  { value: "image", label: "Your image", detail: "Use your own avatar or logo" },
];

export default function WidgetSettingsPage() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [websiteInput, setWebsiteInput] = useState("");
  const [allowedOrigins, setAllowedOrigins] = useState<string[]>([]);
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
    fetch(`/api/widget/config?workspaceId=${encodeURIComponent(id)}`, { headers: workspaceHeaders(), cache: "no-store" })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error?.message || "Could not load widget settings."); const origins = Array.isArray(data.allowedOrigins) ? data.allowedOrigins.filter((item: unknown): item is string => typeof item === "string") : []; setAllowedOrigins(origins); setConfig({ ...data, allowedOrigins: origins, appearance: { ...defaultAppearance, ...(data.appearance || {}) } }); })
      .catch(err => setError(err instanceof Error ? err.message : "Could not load widget settings."))
      .finally(() => setLoading(false));
  }, []);

  function addWebsite() {
    setError(""); setNotice("");
    const origin = normalizeOrigin(websiteInput.trim());
    if (!origin) { setError("Enter a valid website origin, such as https://example.com. Do not include a page path."); return; }
    if (allowedOrigins.includes(origin)) { setError("This website is already on your list."); return; }
    if (allowedOrigins.length >= 2) { setError("This website already has its two supported addresses."); return; }
    if (allowedOrigins.length === 1 && !isSameWebsiteOrigin(allowedOrigins[0], origin)) { setError("This workspace is for one website. Add only its matching www or non-www address."); return; }
    setAllowedOrigins(current => [...current, origin]);
    setWebsiteInput("");
  }

  async function save(rotate = false) {
    setSaving(true); setError(""); setNotice("");
    try {
      if (allowedOrigins.length > 2 || (allowedOrigins.length === 2 && !isSameWebsiteOrigin(allowedOrigins[0], allowedOrigins[1])) || (!config.widgetKey && allowedOrigins.length === 0)) throw new Error("Connect one website, with an optional matching www or non-www address.");
      const response = await fetch("/api/widget/config", { method: "POST", headers: { "Content-Type": "application/json", ...workspaceHeaders() }, body: JSON.stringify({ workspaceId, allowedOrigins, rotate, appearance: config.appearance }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Could not save widget settings.");
      const origins = Array.isArray(data.allowedOrigins) ? data.allowedOrigins : allowedOrigins;
      setAllowedOrigins(origins);
      setConfig({ ...data, allowedOrigins: origins, appearance: { ...defaultAppearance, ...(data.appearance || config.appearance) } });
      setNotice(rotate ? "Widget key rotated. Replace the old embed code on your website." : "Widget settings saved.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save widget settings."); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="surface p-6 text-sm text-muted-foreground">Loading widget settings…</div>;
  if (!workspaceId) return <WorkspaceGate description="Create a workspace and add approved documentation before configuring the chat widget for your website." />;

  const a = config.appearance;
  return <div className="mx-auto max-w-5xl space-y-6">
    <section><div className="eyebrow mb-2">Website integration</div><h1 className="text-3xl font-semibold tracking-[-.04em]">Your website chat</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Connect one website to its own knowledge base, customize the assistant, and preview the experience before installing it.</p></section>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300">{notice}</p>}
    {(allowedOrigins.length > 2 || (allowedOrigins.length === 2 && !isSameWebsiteOrigin(allowedOrigins[0], allowedOrigins[1]))) && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">Your previous settings connected multiple websites. Widget requests are blocked until you remove unrelated addresses and keep only one website, plus its matching www or non-www address. Save the corrected list to restore the widget.</p>}
    <section className="surface space-y-4 p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">1. Your website</h2><p className="mt-1 max-w-xl text-xs leading-5 text-muted-foreground">This workspace has one private knowledge base for one website. Add its main address and, if needed, its matching www or non-www version. Other websites need a separate workspace.</p></div><span className="rounded-full border border-border bg-muted px-3 py-1 text-[11px] font-semibold tabular-nums">{allowedOrigins.length} / 2 addresses</span></div>
      <div className="flex flex-col gap-2 sm:flex-row"><input className="field min-w-0 flex-1" type="url" inputMode="url" autoComplete="url" maxLength={2048} value={websiteInput} onChange={e => setWebsiteInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addWebsite(); } }} placeholder="https://yourcompany.com" aria-label="Website address" disabled={allowedOrigins.length >= 2} /><Button type="button" variant="outline" disabled={!websiteInput.trim() || allowedOrigins.length >= 2} onClick={addWebsite}>Add website</Button></div>
      {allowedOrigins.length ? <ul className="divide-y divide-border rounded-xl border border-border">{allowedOrigins.map(origin => <li key={origin} className="flex min-w-0 items-center gap-3 px-3 py-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">↗</span><span className="min-w-0 flex-1 truncate text-xs font-medium">{origin}</span><button type="button" className="shrink-0 rounded-md px-2 py-1.5 text-[11px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground" onClick={() => setAllowedOrigins(current => current.filter(item => item !== origin))} aria-label={`Remove ${origin}`}>Remove</button></li>)}</ul> : <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center"><p className="text-sm font-medium">{config.widgetKey ? "Widget disabled on all websites" : "No websites connected yet"}</p><p className="mt-1 text-xs text-muted-foreground">{config.widgetKey ? "Save this change to block the widget on every website." : "Add your website address above. You can optionally add its matching www or non-www version."}</p></div>}
      <div className="flex flex-wrap items-center gap-2"><Button disabled={saving || (!config.widgetKey && allowedOrigins.length === 0)} onClick={() => save(false)}>{saving ? "Saving…" : config.widgetKey ? "Save website access" : "Enable website chat"}</Button>{config.widgetKey && <Button variant="outline" disabled={saving} onClick={() => { if (window.confirm("Rotate the public widget key? Your existing website embed will stop working.")) void save(true); }}>Rotate widget key</Button>}</div>
    </section>
    {config.widgetKey && <>
      <section className="surface space-y-5 p-5 md:p-6">
        <div><h2 className="text-sm font-semibold">2. Design your chat widget</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Pick a launcher style, set your brand colors, and customize the welcome experience. Your changes are previewed live.</p></div>
        <div><p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Choose a launcher design</p><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{launcherOptions.map(option => <button type="button" key={option.value} onClick={() => setConfig(current => ({ ...current, appearance: { ...current.appearance, launcherStyle: option.value } }))} aria-pressed={a.launcherStyle === option.value} className={`rounded-xl border p-3 text-left transition ${a.launcherStyle === option.value ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/60"}`}><span className="mb-3 flex h-12 items-center justify-center"><LauncherSample style={option.value} color={a.primaryColor} image={a.launcherImageUrl} label={a.launcherLabel} /></span><span className="block text-xs font-semibold">{option.label}</span><span className="mt-1 block text-[10px] leading-4 text-muted-foreground">{option.detail}</span></button>)}</div></div>
        {a.launcherStyle === "image" && <label className="block text-xs font-medium">Launcher image URL <span className="font-normal text-muted-foreground">(HTTPS image, square avatar recommended)</span><input className="field mt-1" type="url" placeholder="https://yourcompany.com/chat-avatar.png" value={a.launcherImageUrl} onChange={e => setConfig(current => ({ ...current, appearance: { ...current.appearance, launcherImageUrl: e.target.value } }))} /></label>}
        <div className="grid gap-4 sm:grid-cols-3">{([[ "primaryColor", "Brand / launcher color" ], [ "panelColor", "Chat panel background" ], [ "textColor", "Message text" ]] as const).map(([key,label]) => <label key={key} className="block text-xs font-medium">{label}<div className="mt-2 flex items-center gap-2"><input type="color" aria-label={label} value={a[key]} onChange={e => setConfig(current => ({ ...current, appearance: { ...current.appearance, [key]: e.target.value } }))} className="h-10 w-14 cursor-pointer rounded-md border border-border bg-background p-1" /><span className="font-mono text-[11px] text-muted-foreground">{a[key]}</span></div></label>)}</div>
        <div className="grid gap-3 sm:grid-cols-2"><label className="block text-xs font-medium">Chat title<input className="field mt-1" maxLength={80} value={a.headerTitle} onChange={e => setConfig(current => ({ ...current, appearance: { ...current.appearance, headerTitle: e.target.value } }))} /></label><label className="block text-xs font-medium">Launcher label<input className="field mt-1" maxLength={40} value={a.launcherLabel} onChange={e => setConfig(current => ({ ...current, appearance: { ...current.appearance, launcherLabel: e.target.value } }))} /></label></div>
        <label className="block text-xs font-medium">Welcome message<textarea className="field mt-1 min-h-20" maxLength={300} value={a.welcomeMessage} onChange={e => setConfig(current => ({ ...current, appearance: { ...current.appearance, welcomeMessage: e.target.value } }))} /></label>
        <label className="block text-xs font-medium">Header avatar / logo URL <span className="font-normal text-muted-foreground">(optional HTTPS image)</span><input className="field mt-1" type="url" placeholder="https://yourcompany.com/logo.png" value={a.headerImageUrl} onChange={e => setConfig(current => ({ ...current, appearance: { ...current.appearance, headerImageUrl: e.target.value } }))} /></label>
        <div className="rounded-2xl border border-border bg-muted/30 p-4 sm:p-6"><div className="mb-3 flex items-center justify-between"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Live preview</p><span className="text-[10px] text-muted-foreground">Widget preview</span></div><div className="mx-auto w-full max-w-[350px] overflow-hidden rounded-2xl border border-black/10 shadow-xl" style={{ backgroundColor: a.panelColor, color: a.textColor }}><div className="flex items-center gap-3 p-4 text-white" style={{ backgroundColor: a.primaryColor }}>{a.headerImageUrl && <Image src={a.headerImageUrl} alt="" width={36} height={36} unoptimized className="h-9 w-9 rounded-full object-cover" />}<div className="min-w-0"><p className="truncate text-sm font-semibold">{a.headerTitle || "Chat title"}</p><p className="mt-0.5 text-[10px] text-white/75">We’re here to help</p></div><span className="ml-auto text-lg leading-none">×</span></div><div className="min-h-32 space-y-3 p-4"><div className="max-w-[90%] rounded-2xl rounded-tl-md border border-black/10 p-3 text-xs leading-5" style={{ backgroundColor: a.panelColor }}>{a.welcomeMessage || "Your welcome message appears here."}</div><div className="ml-auto max-w-[75%] rounded-2xl rounded-tr-md p-3 text-xs text-white" style={{ backgroundColor: a.primaryColor }}>How can I get help?</div></div><div className="border-t border-black/10 p-3"><div className="rounded-full border border-black/10 px-3 py-2 text-[11px] opacity-50">Type your message…</div><p className="mt-2 text-center text-[9px] opacity-50">Powered by Citable</p></div></div><div className="mt-4 flex justify-end"><LauncherSample style={a.launcherStyle} color={a.primaryColor} image={a.launcherImageUrl} label={a.launcherLabel} /></div></div>
        <Button disabled={saving} onClick={() => save(false)}>{saving ? "Saving…" : "Save widget design"}</Button>
      </section>
      <section className="surface space-y-4 p-5 md:p-6"><div><h2 className="text-sm font-semibold">3. Install on your website</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Paste this code just before the closing <code>&lt;/body&gt;</code> tag. The widget floats above your page and does not take up space in your website layout.</p></div><pre className="overflow-x-auto rounded-xl bg-[#17251f] p-4 text-xs leading-6 text-[#d7f2df]"><code>{embedCode}</code></pre><Button variant="outline" onClick={() => { void navigator.clipboard.writeText(embedCode).then(() => setNotice("Embed code copied."), () => setError("Could not copy automatically. Select and copy the code above.")); }}>Copy embed code</Button><p className="text-xs leading-5 text-muted-foreground">Only the address or matching www/non-www pair listed above can load the widget or submit questions. The server checks the origin on both appearance and chat requests.</p></section>
    </>}
  </div>;
}

function LauncherSample({ style, color, image, label }: { style: LauncherStyle; color: string; image: string; label: string }) {
  if (style === "image" && image) return <Image src={image} alt="" width={44} height={44} unoptimized className="h-11 w-11 rounded-full border border-black/10 object-cover shadow-md" />;
  if (style === "text") return <span className="rounded-full px-4 py-3 text-[10px] font-semibold text-white shadow-md" style={{ backgroundColor: color }}>{label || "Chat with us"}</span>;
  const icon = style === "robot" ? "🤖" : style === "support" ? "🎧" : "💬";
  return <span className="grid h-12 w-12 place-items-center rounded-full text-2xl text-white shadow-md" style={{ backgroundColor: color }}>{style === "support" ? <span className="text-xl">🎧</span> : style === "bubble" ? <span className="text-xl">💬</span> : icon}</span>;
}
