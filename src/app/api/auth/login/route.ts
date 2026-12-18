export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { verifyPassword } from "@/lib/auth/password";
import { signToken } from "@/lib/auth/token";
import { getDb, user } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function POST(req: Request): Promise<Response> {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Email and password are required" } },
        { status: 400 }
      );
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(user)
      .where(eq(user.email, email));

    if (!existing) {
      return NextResponse.json(
        { error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } },
        { status: 401 }
      );
    }

    const ok = await verifyPassword(password, existing.passwordHash);
    if (!ok) {
      return NextResponse.json(
        { error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } },
        { status: 401 }
      );
    }

    const token = await signToken({
      userId: existing.id,
      workspaceId: existing.workspaceId,
    });

    return NextResponse.json({
      user: { id: existing.id, email: existing.email },
      token,
    });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
