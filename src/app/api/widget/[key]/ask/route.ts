import { readJsonBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, workspace } from "@/lib/db";
import { askWorkspaceQuestion } from "@/lib/ask-workspace-question";
import { isAllowedWidgetOrigin } from "@/lib/widget/origins";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_QUESTION_LENGTH = 2000;

async function resolveWidget(key: string, origin: string | null) {
  if (!/^[A-Za-z0-9_-]{24,80}$/.test(key)) return null;
  const [record] = await getDb().select({ id: workspace.id, allowedOrigins: workspace.widgetAllowedOrigins })
    .from(workspace).where(eq(workspace.widgetKey, key)).limit(1);
  if (!record || !isAllowedWidgetOrigin(origin, record.allowedOrigins || [])) return null;
  return record;
}

function cors(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "600",
  };
}

export async function OPTIONS(req: Request, context: { params: Promise<{ key: string }> }): Promise<Response> {
  try {
    const { key } = await context.params;
    const origin = req.headers.get("origin");
    if (!origin || !(await resolveWidget(key, origin))) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers: cors(origin) });
  } catch {
    return new Response(null, { status: 503 });
  }
}

export async function POST(req: Request, context: { params: Promise<{ key: string }> }): Promise<Response> {
  try {
    const { key } = await context.params;
    const origin = req.headers.get("origin");
    if (!origin) return NextResponse.json({ error: { code: "ORIGIN_REQUIRED", message: "A website origin is required." } }, { status: 403 });
    const widget = await resolveWidget(key, origin);
    if (!widget) return NextResponse.json({ error: { code: "WIDGET_ORIGIN_DENIED", message: "This website is not allowed to use this chat widget." } }, { status: 403 });
    const body = await readJsonBody(req, 8_000);
    const questionText = typeof body.question === "string" ? body.question.trim() : "";
    if (!questionText || questionText.length > MAX_QUESTION_LENGTH) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: `Question must be between 1 and ${MAX_QUESTION_LENGTH} characters.` } }, { status: 400, headers: cors(origin) });
    }
    const result = await askWorkspaceQuestion(widget.id, questionText, "widget");
    if (result.status !== 200) return NextResponse.json({ error: result.error }, { status: result.status, headers: cors(origin) });
    return NextResponse.json({
      answer: result.answer,
      citations: result.citations.map((citation) => ({ sourceTitle: citation.sourceTitle, anchor: citation.anchor, quote: citation.quote })),
      confidence: result.confidence,
      covered: result.covered,
    }, { headers: cors(origin) });
  } catch (error) {
    if (isRequestBodyTooLarge(error)) return NextResponse.json({ error: { code: "REQUEST_TOO_LARGE", message: "Question is too large." } }, { status: 413, headers: req.headers.get("origin") ? cors(req.headers.get("origin")!) : undefined });
    if (isRequestBodyInvalid(error)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "A valid JSON object is required." } }, { status: 400, headers: req.headers.get("origin") ? cors(req.headers.get("origin")!) : undefined });
    if (error instanceof SyntaxError) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "A valid JSON object is required." } }, { status: 400, headers: req.headers.get("origin") ? cors(req.headers.get("origin")!) : undefined });
    console.error("Public widget ask failed:", error);
    const origin = req.headers.get("origin");
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "The chat service is temporarily unavailable." } }, { status: 500, headers: origin ? cors(origin) : undefined });
  }
}
