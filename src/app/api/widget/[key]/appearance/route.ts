import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, workspace, agentConfig } from "@/lib/db";
import { isAllowedWidgetOrigin } from "@/lib/widget/origins";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_APPEARANCE = { primaryColor: "#173c2c", panelColor: "#ffffff", textColor: "#18231c", headerTitle: "Ask us anything", welcomeMessage: "Hi! Ask a question and I’ll look for an answer in our documentation.", launcherLabel: "Chat with us", headerImageUrl: "", launcherStyle: "bubble", launcherImageUrl: "" };
const LAUNCHER_STYLES = new Set(["bubble", "support", "robot", "text", "image"]);

function safeImageUrl(value: string): string {
  if (!value) return "";
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? url.toString().slice(0, 1000) : ""; }
  catch { return ""; }
}

function sanitize(value: unknown) {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const color = (key: string, fallback: string) => typeof input[key] === "string" && /^#[0-9a-fA-F]{6}$/.test(input[key] as string) ? input[key] : fallback;
  const text = (key: string, fallback: string, max: number) => typeof input[key] === "string" ? (input[key] as string).trim().slice(0, max) : fallback;
  return {
    ...DEFAULT_APPEARANCE,
    primaryColor: color("primaryColor", DEFAULT_APPEARANCE.primaryColor),
    panelColor: color("panelColor", DEFAULT_APPEARANCE.panelColor),
    textColor: color("textColor", DEFAULT_APPEARANCE.textColor),
    headerTitle: text("headerTitle", DEFAULT_APPEARANCE.headerTitle, 80),
    welcomeMessage: text("welcomeMessage", DEFAULT_APPEARANCE.welcomeMessage, 300),
    launcherLabel: text("launcherLabel", DEFAULT_APPEARANCE.launcherLabel, 40),
    headerImageUrl: safeImageUrl(text("headerImageUrl", "", 1000)),
    launcherStyle: typeof input.launcherStyle === "string" && LAUNCHER_STYLES.has(input.launcherStyle) ? input.launcherStyle : DEFAULT_APPEARANCE.launcherStyle,
    launcherImageUrl: safeImageUrl(text("launcherImageUrl", "", 1000)),
  };
}

export async function GET(req: Request, context: { params: Promise<{ key: string }> }): Promise<Response> {
  const origin = req.headers.get("origin");
  const { key } = await context.params;
  if (!origin || !/^[A-Za-z0-9_-]{24,80}$/.test(key)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = getDb();
  const [record] = await db.select({ id: workspace.id, allowedOrigins: workspace.widgetAllowedOrigins }).from(workspace).where(eq(workspace.widgetKey, key)).limit(1);
  if (!record || !isAllowedWidgetOrigin(origin, record.allowedOrigins || [])) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [agent] = await db.select({ settings: agentConfig.settings }).from(agentConfig).where(eq(agentConfig.workspaceId, record.id)).limit(1);
  const settings = agent?.settings && typeof agent.settings === "object" ? agent.settings as Record<string, unknown> : {};
  return NextResponse.json({ appearance: sanitize(settings.widgetAppearance) }, {
    headers: { "Access-Control-Allow-Origin": origin, "Vary": "Origin", "Cache-Control": "no-store" },
  });
}
