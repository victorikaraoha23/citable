/**
 * Validate browser mutations against the origin that actually received the request.
 *
 * NEXT_PUBLIC_APP_URL is a canonical URL for links, not a reliable CSRF boundary:
 * production and preview deployments can be opened through multiple valid hostnames.
 * Comparing against request.url keeps the check same-origin without trusting arbitrary
 * Origin values or weakening the requirement that browsers send an Origin header.
 */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}
