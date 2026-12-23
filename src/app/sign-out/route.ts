import { signOut } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Sign-out must be a POST action. A GET endpoint is unsafe here because
// Next.js <Link> prefetches visible GET routes, which would revoke sessions
// merely because the dashboard rendered its Sign out link.
export async function GET() {
  return new Response("Method Not Allowed", {
    status: 405,
    headers: { Allow: "POST", "Cache-Control": "no-store" },
  });
}

export async function POST(req: Request) {
  const requestOrigin = req.headers.get("origin");
  const appOrigin = new URL(req.url).origin;
  if (requestOrigin && requestOrigin !== appOrigin) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const returnTo = process.env.WORKOS_SIGN_OUT_REDIRECT_URI || appOrigin;
  await signOut({ returnTo });
  return NextResponse.redirect(new URL("/", returnTo), {
    headers: { "Cache-Control": "no-store" },
  });
}
