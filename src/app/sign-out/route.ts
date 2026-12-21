import { signOut } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const returnTo = process.env.WORKOS_SIGN_OUT_REDIRECT_URI || new URL(req.url).origin;
  await signOut({ returnTo });
  return NextResponse.redirect(new URL("/", returnTo));
}
