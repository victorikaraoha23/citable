import { getWorkOS, saveSession } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  userId: z.string().min(1).max(128),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(128),
  code: z.string().trim().min(6).max(10),
});
function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(process.env.NEXT_PUBLIC_APP_URL || request.url).origin; } catch { return false; }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter the verification code sent to your email." }, { status: 400 });
  try {
    const workos = getWorkOS();
    await workos.userManagement.verifyEmail({ userId: parsed.data.userId, code: parsed.data.code });
    const session = await workos.userManagement.authenticateWithPassword({
      clientId: process.env.WORKOS_CLIENT_ID!,
      email: parsed.data.email,
      password: parsed.data.password,
    });
    await saveSession(session, request.url);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("WorkOS email verification failed", error);
    return NextResponse.json({ error: "That verification code is invalid or expired. Request a new code and try again." }, { status: 400 });
  }
}
