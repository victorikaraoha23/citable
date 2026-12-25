import { getWorkOS, saveSession } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(128) });
function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(process.env.NEXT_PUBLIC_APP_URL || request.url).origin; } catch { return false; }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
  try {
    const response = await getWorkOS().userManagement.authenticateWithPassword({ clientId: process.env.WORKOS_CLIENT_ID!, email: parsed.data.email, password: parsed.data.password });
    await saveSession(response, request.url);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("WorkOS password authentication failed", error);
    return NextResponse.json({ error: "Email or password is incorrect. Check your details and try again." }, { status: 401 });
  }
}
