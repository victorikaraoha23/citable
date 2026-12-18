export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(): Promise<Response> {
  try {
    const db = getDb();
    await db.execute("SELECT 1");
    return NextResponse.json({ status: "ready", service: "citable" });
  } catch (err) {
    return NextResponse.json(
      { status: "not ready", service: "citable", error: (err as Error).message },
      { status: 503 }
    );
  }
}
