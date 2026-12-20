import { hasWorkspaceAccess } from "@/lib/security/workspace-access";
import { askWorkspaceQuestion } from "@/lib/ask-workspace-question";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_QUESTION_LENGTH = 2000;

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await req.json();
    const questionText = typeof body.question === "string" ? body.question.trim() : "";
    const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
    if (!workspaceId) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId is required" } }, { status: 400 });
    if (!questionText || questionText.length > MAX_QUESTION_LENGTH) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: `Question must be between 1 and ${MAX_QUESTION_LENGTH} characters` } }, { status: 400 });
    if (!(await hasWorkspaceAccess(req, workspaceId))) return NextResponse.json({ error: { code: "WORKSPACE_ACCESS_DENIED", message: "This browser does not have access to this workspace. Reconnect using its workspace key." } }, { status: 403 });
    const result = await askWorkspaceQuestion(workspaceId, questionText, "web");
    if (result.status !== 200) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ answer: result.answer, citations: result.citations, confidence: result.confidence, covered: result.covered, gap: result.gap });
  } catch (err) {
    console.error("Ask API failed:", err);
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } }, { status: 500 });
  }
}
