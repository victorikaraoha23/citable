import { readJsonBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, workspace, agentConfig } from "@/lib/db";
import { hasWorkspaceAccess } from "@/lib/security/auth";
import { isSameWebsiteOrigin, normalizeOrigin } from "@/lib/widget/origins";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type LauncherStyle = "bubble" | "support" | "robot" | "text" | "image";
type WidgetAppearance = { primaryColor: string; panelColor: string; textColor: string; headerTitle: string; welcomeMessage: string; launcherLabel: string; headerImageUrl: string; launcherStyle: LauncherStyle; launcherImageUrl: string };
const DEFAULT_APPEARANCE: WidgetAppearance = { primaryColor: "#173c2c", panelColor: "#ffffff", textColor: "#18231c", headerTitle: "Ask us anything", welcomeMessage: "Hi! Ask a question and I’ll look for an answer in our documentation.", launcherLabel: "Chat with us", headerImageUrl: "", launcherStyle: "bubble", launcherImageUrl: "" };
const COLOR = /^#[0-9a-fA-F]{6}$/;
const LAUNCHER_STYLES = new Set<LauncherStyle>(["bubble", "support", "robot", "text", "image"]);

function safeImageUrl(value: string): string {
  if (!value) return "";
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? url.toString().slice(0, 1000) : ""; }
  catch { return ""; }
}

function parseAppearance(value: unknown): WidgetAppearance {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const color = (key: keyof WidgetAppearance, fallback: string) => typeof input[key] === "string" && COLOR.test(input[key] as string) ? input[key] as string : fallback;
  const text = (key: keyof WidgetAppearance, fallback: string, max: number) => typeof input[key] === "string" ? (input[key] as string).trim().slice(0, max) : fallback;
  const launcherStyle = typeof input.launcherStyle === "string" && LAUNCHER_STYLES.has(input.launcherStyle as LauncherStyle) ? input.launcherStyle as LauncherStyle : DEFAULT_APPEARANCE.launcherStyle;
  return { primaryColor: color("primaryColor", DEFAULT_APPEARANCE.primaryColor), panelColor: color("panelColor", DEFAULT_APPEARANCE.panelColor), textColor: color("textColor", DEFAULT_APPEARANCE.textColor), headerTitle: text("headerTitle", DEFAULT_APPEARANCE.headerTitle, 80), welcomeMessage: text("welcomeMessage", DEFAULT_APPEARANCE.welcomeMessage, 300), launcherLabel: text("launcherLabel", DEFAULT_APPEARANCE.launcherLabel, 40), headerImageUrl: safeImageUrl(text("headerImageUrl", "", 1000)), launcherStyle, launcherImageUrl: safeImageUrl(text("launcherImageUrl", "", 1000)) };
}

async function authorized(req: Request, workspaceId: string) {
  return workspaceId ? hasWorkspaceAccess(req, workspaceId) : false;
}

export async function GET(req: Request): Promise<Response> {
  try {
    const workspaceId = new URL(req.url).searchParams.get("workspaceId") || "";
    if (!workspaceId) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required." } }, { status: 400 });
    if (!(await authorized(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    const db = getDb();
    const [record] = await db.select({ widgetKey: workspace.widgetKey, allowedOrigins: workspace.widgetAllowedOrigins }).from(workspace).where(eq(workspace.id, workspaceId)).limit(1);
    if (!record) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workspace not found." } }, { status: 404 });
    const [agent] = await db.select({ settings: agentConfig.settings }).from(agentConfig).where(eq(agentConfig.workspaceId, workspaceId)).limit(1);
    const settings = agent?.settings && typeof agent.settings === "object" ? agent.settings as Record<string, unknown> : {};
    return NextResponse.json({ widgetKey: record.widgetKey, allowedOrigins: record.allowedOrigins || [], appearance: parseAppearance(settings.widgetAppearance) });
  } catch (error) {
    console.error("Widget config read failed:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not load widget settings." } }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await readJsonBody(req, 16_000);
    const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
    if (!workspaceId) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required." } }, { status: 400 });
    if (!(await authorized(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Workspace access denied." } }, { status: 403 });
    if (!Array.isArray(body.allowedOrigins) || body.allowedOrigins.length > 2) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Connect one website. You may add its matching www or non-www address." } }, { status: 400 });
    }
    const origins = body.allowedOrigins.map((item: unknown) => typeof item === "string" ? normalizeOrigin(item.trim()) : null);
    if (origins.some((item: string | null) => !item) || new Set(origins).size !== origins.length) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Use unique website origins only, such as https://example.com. Do not include paths." } }, { status: 400 });
    }
    if (origins.length === 2 && !isSameWebsiteOrigin(origins[0] as string, origins[1] as string)) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "A workspace can connect only one website. The second address must be its www or non-www counterpart." } }, { status: 400 });
    }
    const db = getDb();
    const [existing] = await db.select({ widgetKey: workspace.widgetKey }).from(workspace).where(eq(workspace.id, workspaceId)).limit(1);
    if (!existing) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workspace not found." } }, { status: 404 });
    const widgetKey = body.rotate === true || !existing.widgetKey ? randomBytes(24).toString("base64url") : existing.widgetKey;
    await db.update(workspace).set({ widgetKey, widgetAllowedOrigins: origins as string[] }).where(eq(workspace.id, workspaceId));
    const [agent] = await db.select().from(agentConfig).where(eq(agentConfig.workspaceId, workspaceId)).limit(1);
    const settings = agent?.settings && typeof agent.settings === "object" ? agent.settings as Record<string, unknown> : {};
    const appearance = parseAppearance(body.appearance ?? settings.widgetAppearance);
    if (agent) await db.update(agentConfig).set({ settings: { ...settings, widgetAppearance: appearance }, updatedAt: new Date() }).where(eq(agentConfig.id, agent.id));
    else await db.insert(agentConfig).values({ workspaceId, instructions: "", tone: "professional", settings: { widgetAppearance: appearance } });
    return NextResponse.json({ widgetKey, allowedOrigins: origins, appearance });
  } catch (error) {
    if (isRequestBodyTooLarge(error)) return NextResponse.json({ error: { code: "REQUEST_TOO_LARGE", message: "Request body is too large." } }, { status: 413 });
    if (isRequestBodyInvalid(error)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be a valid JSON object." } }, { status: 400 });
    console.error("Widget config save failed:", error);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not save widget settings." } }, { status: 500 });
  }
}
