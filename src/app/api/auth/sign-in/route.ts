import { getWorkOS, saveSession } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/auth-request";

const schema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(128) });

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Request could not be verified. Refresh the page and try again." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });

  try {
    const response = await getWorkOS().userManagement.authenticateWithPassword({
      clientId: process.env.WORKOS_CLIENT_ID!,
      email: parsed.data.email,
      password: parsed.data.password,
    });
    await saveSession(response, request.url);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("WorkOS password authentication failed", error);
    return NextResponse.json({ error: "Email or password is incorrect. Check your details and try again." }, { status: 401 });
  }
}
