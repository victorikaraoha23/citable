import { getWorkOS } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/auth-request";

const schema = z.object({ email: z.string().trim().email().max(254) });

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Request could not be verified. Refresh the page and try again." }, { status: 403 });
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
