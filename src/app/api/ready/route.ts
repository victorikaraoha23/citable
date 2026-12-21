export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { validateAuthEnv } from "@/lib/security/auth-env";

export async function GET(): Promise<Response> {
  try {
    validateAuthEnv();
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({ status: "ready", service: "citable" });
  } catch (err) {
    return NextResponse.json(
      { status: "not ready", service: "citable", error: (err as Error).message },
      { status: 503 }
    );
  }
}
