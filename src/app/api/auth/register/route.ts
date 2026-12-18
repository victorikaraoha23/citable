export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth/password";
import { signToken } from "@/lib/auth/token";
import { getDb, user, workspace } from "@/lib/db";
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
    const existing = await db
      .select()
      .from(user)
      .where(eq(user.email, email));

    if (existing.length > 0) {
      return NextResponse.json(
        { error: { code: "DUPLICATE", message: "User already exists" } },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const [newWorkspace] = await db
      .insert(workspace)
      .values({ name: `${email}'s workspace` })
      .returning();
    const [newUser] = await db
      .insert(user)
      .values({ email, passwordHash, workspaceId: newWorkspace.id })
      .returning();

    const token = await signToken({
      userId: newUser.id,
      workspaceId: newUser.workspaceId,
    });

    return NextResponse.json({
      user: { id: newUser.id, email: newUser.email },
      token,
    });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
      { status: 500 }
    );
  }
}
