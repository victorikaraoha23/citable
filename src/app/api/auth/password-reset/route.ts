import { getWorkOS } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({ email: z.string().trim().email().max(254) });
function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(process.env.NEXT_PUBLIC_APP_URL || request.url).origin; } catch { return false; }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  try {
    await getWorkOS().userManagement.createPasswordReset({ email: parsed.data.email });
  } catch (error) {
    // Do not reveal whether an account exists.
    console.error("WorkOS password reset request failed", error);
  }
  return NextResponse.json({ submitted: true });
}
