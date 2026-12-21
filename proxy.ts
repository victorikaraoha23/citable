import { authkitProxy } from "@workos-inc/authkit-nextjs";

// Refresh and validate WorkOS sessions before the App Router handles requests.
// Authorization remains enforced in server layouts and API handlers.
export default authkitProxy();

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)"],
};
