import { getWorkOS } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/auth-request";

const schema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(128),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Request could not be verified. Refresh the page and try again." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter your name, a valid email, and a password of at least 10 characters." }, { status: 400 });

  try {
    const workos = getWorkOS();
    const user = await workos.userManagement.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
    });
    await workos.userManagement.sendVerificationEmail({ userId: user.id });
    return NextResponse.json({ verificationRequired: true, userId: user.id });
  } catch (error) {
    console.error("WorkOS account creation failed", error);
    return NextResponse.json({ error: "We couldn't create this account. Check the details or try signing in if you already registered." }, { status: 400 });
  }
}
