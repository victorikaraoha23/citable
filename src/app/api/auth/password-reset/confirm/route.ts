import { getWorkOS } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({ token: z.string().min(1).max(2048), password: z.string().min(10).max(128) });
function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(process.env.NEXT_PUBLIC_APP_URL || request.url).origin; } catch { return false; }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "The reset link is invalid or expired." }, { status: 400 });
  try {
    await getWorkOS().userManagement.resetPassword({ token: parsed.data.token, newPassword: parsed.data.password });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("WorkOS password reset confirmation failed", error);
    return NextResponse.json({ error: "The reset link is invalid or expired. Request a new one and try again." }, { status: 400 });
  }
}
