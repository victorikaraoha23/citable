import { readJsonBody, isRequestBodyTooLarge, isRequestBodyInvalid } from "@/lib/http/request-body";
import { hasWorkspaceAccess } from "@/lib/security/auth";
import { askWorkspaceQuestion } from "@/lib/ask-workspace-question";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_QUESTION_LENGTH = 2000;

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await readJsonBody(req, 16_000);
    const questionText = typeof body.question === "string" ? body.question.trim() : "";
    const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
    if (!workspaceId) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } }, { status: 400 });
    if (!questionText || questionText.length > MAX_QUESTION_LENGTH) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: `Question must be between 1 and ${MAX_QUESTION_LENGTH} characters` } }, { status: 400 });
    if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "Your account does not own this workspace. Select a workspace you own or claim an existing one." } }, { status: 403 });
    const result = await askWorkspaceQuestion(workspaceId, questionText, "web");
    if (result.status !== 200) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ answer: result.answer, citations: result.citations, confidence: result.confidence, covered: result.covered, intent: result.intent, gap: result.gap });
  } catch (err) {
    if (isRequestBodyTooLarge(err)) return NextResponse.json({ error: { code: "REQUEST_TOO_LARGE", message: "Request body is too large." } }, { status: 413 });
    if (isRequestBodyInvalid(err)) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Request body must be a valid JSON object." } }, { status: 400 });
    console.error("Ask API failed:", err);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } }, { status: 500 });
  }
}
