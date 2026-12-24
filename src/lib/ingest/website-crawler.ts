import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { isPublicIp, fetchUrlText } from "./fetch-url";

const MAX_PAGES = 20;
const MAX_RESULT_BYTES = 2_000_000;
const MAX_DEPTH = 3;
const CRAWL_TIMEOUT_MS = 28_000;

export async function validateCrawlUrl(input: string): Promise<string> {
  let url: URL;
  try { url = new URL(input); } catch { throw new Error("Enter a valid website URL."); }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.href.slice(url.protocol.length + 2).split("/")[0].includes("@") || url.port && url.port !== (url.protocol === "https:" ? "443" : "80")) {
    throw new Error("Use a public HTTP or HTTPS website URL without credentials or a custom port.");
  }
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Private or local network addresses cannot be imported.");
  }
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => !isPublicIp(address))) {
    throw new Error("This address is not allowed. Use a publicly accessible website.");
  }
  url.hash = "";
  return url.toString();
}

export type CrawledPage = { url: string; title: string; markdown: string };
export type WebsiteCrawlResult = { pages: CrawledPage[]; errors: Array<{ url: string; message: string }> };

/**
 * Bounded same-origin crawler. Every page is fetched through fetchUrlText,
 * which pins DNS resolution and rejects private, loopback and link-local IPs.
 * No third-party crawl API, browser service, or API credential is used.
 */
export async function crawlWebsite(input: string, pageLimit = MAX_PAGES): Promise<WebsiteCrawlResult> {
  const startUrl = await validateCrawlUrl(input);
  const origin = new URL(startUrl).origin;
  const host = new URL(startUrl).hostname.toLowerCase();
  const limit = Math.min(MAX_PAGES, Math.max(1, Math.floor(pageLimit)));
  const startedAt = Date.now();
  const sitemapUrl = new URL("/sitemap.xml", origin).toString();
  const queue: Array<{ url: string; depth: number }> = [{ url: startUrl, depth: 0 }, { url: sitemapUrl, depth: 0 }];
  const queued = new Set([startUrl, sitemapUrl]);
  const visited = new Set<string>();
  const pages: CrawledPage[] = [];
  const errors: Array<{ url: string; message: string }> = [];
  let totalBytes = 0;

  while (queue.length && pages.length < limit && Date.now() - startedAt < CRAWL_TIMEOUT_MS) {
    const batch = queue.splice(0, Math.min(4, limit - pages.length));
    const results = await Promise.all(batch.map(async item => {
      try { return { item, result: await fetchUrlText(item.url, origin) }; }
      catch (error) { return { item, error: error instanceof Error ? error.message : "Page could not be fetched." }; }
    }));
    for (const entry of results) {
      visited.add(entry.item.url);
      if ("error" in entry) {
        errors.push({ url: entry.item.url, message: (entry.error || "Page could not be fetched.").slice(0, 240) });
        continue;
      }
      const result = entry.result;
      const canonical = new URL(result.canonicalUrl);
      if (canonical.origin !== origin || canonical.hostname.toLowerCase() !== host) {
        errors.push({ url: entry.item.url, message: "Redirected outside the original website; skipped." });
        continue;
      }
      const markdown = result.text.trim();
      const bytes = Buffer.byteLength(markdown, "utf8");
      if (markdown && totalBytes + bytes > MAX_RESULT_BYTES) {
        errors.push({ url: result.canonicalUrl, message: "Website content limit reached; remaining pages were skipped." });
        queue.length = 0;
        break;
      }
      if (markdown) {
        totalBytes += bytes;
        pages.push({ url: result.canonicalUrl, title: result.title.slice(0, 180), markdown });
      }
      if (entry.item.depth < MAX_DEPTH) {
        for (const link of result.links) {
          if (queue.length + pages.length >= limit * 3) break;
          try {
            const candidate = new URL(link);
            if (candidate.origin !== origin || candidate.hostname.toLowerCase() !== host) continue;
            candidate.hash = "";
            candidate.search = "";
            if (!candidate.pathname || /\.(?:pdf|zip|png|jpe?g|gif|svg|webp|mp4|mp3|css|js)$/i.test(candidate.pathname)) continue;
            const normalized = candidate.toString();
            if (!queued.has(normalized) && !visited.has(normalized) && normalized !== sitemapUrl) {
              queued.add(normalized);
              queue.push({ url: normalized, depth: entry.item.depth + 1 });
            }
          } catch { /* Ignore malformed links. */ }
        }
      }
    }
  }
  if (!pages.length) throw new Error(errors[0]?.message || "The crawler could not find readable pages on this website.");
  return { pages, errors };
}
