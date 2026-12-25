/**
 * Validate browser mutations against the authority that received the request.
 *
 * Next.js may construct request.url from an internal/proxy URL rather than the
 * public hostname. Use the incoming Host header for the authority and the
 * trusted proxy protocol when present. Never fall back to NEXT_PUBLIC_APP_URL:
 * it is a canonical link target and may differ from a valid deployment alias.
 */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    const suppliedOrigin = new URL(origin);
    const host = request.headers.get("host");
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const requestUrl = new URL(request.url);
    const protocol = forwardedProto || requestUrl.protocol.slice(0, -1);
    const authority = host || requestUrl.host;

    if (!["http", "https"].includes(protocol)) return false;

    return suppliedOrigin.origin === `${protocol}://${authority}`;
  } catch {
    return false;
  }
}
