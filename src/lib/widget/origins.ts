export function normalizeOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin === 'null' || url.username || url.password) return null;
    if (url.pathname !== '/' || url.search || url.hash) return null;
    return url.origin;
  } catch { return null; }
}

/**
 * A workspace represents one website. The only alternate origin we accept is
 * its www/non-www counterpart; protocol and port must remain identical.
 * We intentionally do not guess registrable domains or allow arbitrary
 * subdomains because doing so safely requires a public-suffix database.
 */
export function isSameWebsiteOrigin(left: string, right: string): boolean {
  const a = normalizeOrigin(left);
  const b = normalizeOrigin(right);
  if (!a || !b) return false;
  const aUrl = new URL(a);
  const bUrl = new URL(b);
  const canonicalHost = (hostname: string) => hostname.toLowerCase().replace(/^www\./, '');
  return aUrl.protocol === bUrl.protocol
    && aUrl.port === bUrl.port
    && canonicalHost(aUrl.hostname) === canonicalHost(bUrl.hostname);
}

export function isAllowedWidgetOrigin(origin: string | null, allowedOrigins: string[]): boolean {
  if (!origin || allowedOrigins.length < 1 || allowedOrigins.length > 2) return false;
  const normalized = normalizeOrigin(origin);
  const normalizedAllowed = allowedOrigins.map(normalizeOrigin);
  if (!normalized || normalizedAllowed.some((item) => !item)) return false;
  const origins = normalizedAllowed as string[];
  if (new Set(origins).size !== origins.length) return false;
  if (origins.length === 2 && !isSameWebsiteOrigin(origins[0], origins[1])) return false;
  return origins.includes(normalized);
}
