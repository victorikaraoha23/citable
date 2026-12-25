import { getWorkOS, saveSession } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/auth-request";

const schema = z.object({
  userId: z.string().min(1).max(128),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(128),
  code: z.string().trim().min(6).max(10),
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Request could not be verified. Refresh the page and try again." }, { status: 403 });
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
