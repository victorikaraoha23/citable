import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { extractLinksFromHtml, extractPageContentFromHtml } from "@/lib/ingest/html";

type PublicAddress = { address: string; family: number };
type LookupCallback = (...values: unknown[]) => void;
const MAX_RESPONSE_BYTES = 3 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 10_000;

function ipv4ToNumber(address: string): number {
  return address.split(".").reduce((value, part) => ((value << 8) | Number(part)) >>> 0, 0);
}

function inCidr(address: string, network: string, bits: number): boolean {
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (ipv4ToNumber(address) & mask) === (ipv4ToNumber(network) & mask);
}

export function isPublicIp(address: string): boolean {
  const family = isIP(address);
  if (family === 4) {
    const blocked: Array<[string, number]> = [
      ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
      ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24],
      ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24],
      ["224.0.0.0", 4], ["240.0.0.0", 4],
    ];
    return !blocked.some(([network, bits]) => inCidr(address, network, bits));
  }
  if (family === 6) {
    const normalized = address.toLowerCase().split("%")[0];
    // Only global-unicast IPv6 is accepted. The 2001::/23 block is reserved
    // for protocol assignments (including several transition/benchmarking
    // ranges), not ordinary public website hosts. Reject it as a whole rather
    // than maintaining a fragile list of individual sub-prefixes.
    const groups = normalized.split("::");
    const firstGroup = Number.parseInt(groups[0]?.split(":")[0] || "0", 16);
    const secondGroupText = groups[0]?.split(":")[1] || groups[1]?.split(":")[0] || "0";
    const secondGroup = Number.parseInt(secondGroupText, 16);
    const isProtocolAssignment = firstGroup === 0x2001 && secondGroup <= 0x01ff;
    const isDocumentation = firstGroup === 0x2001 && secondGroup === 0x0db8;
    const is6to4 = firstGroup === 0x2002;
    const isDocumentationV2 = firstGroup === 0x3fff && secondGroup <= 0x0fff;
    return (normalized.startsWith("2") || normalized.startsWith("3"))
      && !isProtocolAssignment && !isDocumentation && !is6to4 && !isDocumentationV2;
  }
  return false;
}

async function resolvePublicAddress(hostname: string): Promise<PublicAddress> {
  const literalFamily = isIP(hostname);
  const addresses = literalFamily
    ? [{ address: hostname, family: literalFamily }]
    : await lookup(hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some((entry) => !isPublicIp(entry.address))) {
    throw new Error("This address is not allowed. Use a publicly accessible website.");
  }
  return addresses[0];
}

export function createPinnedLookup(address: PublicAddress) {
  return (...args: unknown[]) => {
    const callback = args[2] as LookupCallback;
    const options = args[1];
    // Node's dns.lookup callback has two different signatures. When the
    // request asks for all addresses, it expects an array of { address, family }
    // records; passing the scalar overload here makes Node read an undefined IP.
    if (typeof options === "object" && options !== null && "all" in options && options.all === true) {
      callback(null, [{ address: address.address, family: address.family }]);
      return;
    }
    callback(null, address.address, address.family);
  };
}

async function requestPinned(url: URL, address: PublicAddress): Promise<{ status: number; headers: import("node:http").IncomingHttpHeaders; body: Buffer }> {
  const transport = url.protocol === "https:" ? httpsRequest : httpRequest;
  return new Promise((resolve, reject) => {
    const req = transport(url, {
      method: "GET",
      headers: { "user-agent": "CitableBot/1.0 (+https://citable.app)", accept: "text/html,application/xhtml+xml,text/plain" },
      lookup: createPinnedLookup(address) as never,
      servername: url.hostname,
    }, (res) => {
      const chunks: Buffer[] = [];
      let size = 0;
      res.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_RESPONSE_BYTES) {
          req.destroy(new Error("The webpage is too large to import (3 MB maximum)."));
          return;
        }
        chunks.push(Buffer.from(chunk));
      });
      res.on("end", () => resolve({ status: res.statusCode || 0, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on("error", reject);
    });
    req.setTimeout(TIMEOUT_MS, () => req.destroy(new Error("The website took too long to respond.")));
    req.on("error", reject);
    req.end();
  });
}

export async function fetchUrlText(input: string, expectedOrigin?: string): Promise<{ title: string; text: string; canonicalUrl: string; links: string[] }> {
  let current: URL;
  try { current = new URL(input); } catch { throw new Error("Enter a valid website URL."); }
  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
    if (!["http:", "https:"].includes(current.protocol) || current.username || current.password || current.port && current.port !== (current.protocol === "https:" ? "443" : "80")) {
      throw new Error("Only public HTTP or HTTPS website URLs are supported.");
    }
    const hostname = current.hostname.toLowerCase();
    if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
      throw new Error("Private or local network addresses cannot be imported.");
    }
    const address = await resolvePublicAddress(hostname);
    const response = await requestPinned(current, address);
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.location;
      if (!location || redirects === MAX_REDIRECTS) throw new Error("The website redirected too many times.");
      current = new URL(location, current);
      if (expectedOrigin && current.origin !== expectedOrigin) throw new Error("Website crawling cannot follow redirects outside the original website.");
      continue;
    }
    if (response.status < 200 || response.status >= 300) throw new Error(`The website returned an error (${response.status}).`);
    const type = String(response.headers["content-type"] || "").toLowerCase();
    if (!/(text\/html|application\/xhtml\+xml|text\/plain|application\/xml|text\/xml)/.test(type)) throw new Error("This URL does not point to a supported webpage or text document.");
    const source = response.body.toString("utf8");
    if (type.includes("xml")) {
      const links = [...source.matchAll(/<loc[^>]*>\s*([^<]+)\s*<\/loc>/gi)].map(match => match[1].trim().replace(/&amp;/gi, "&").replace(/&quot;/gi, "\"").replace(/&apos;/gi, "\'")).filter(Boolean).slice(0, 200);
      return { title: "Sitemap", text: "", canonicalUrl: current.toString(), links };
    }
    if (type.includes("text/plain")) return { title: current.hostname, text: source.trim(), canonicalUrl: current.toString(), links: [] };
    const { title, text } = extractPageContentFromHtml(source, current.hostname);
    if (!text) throw new Error("No readable text was found on this webpage.");
    if (text.length > 2_000_000) throw new Error("The extracted webpage text is too large to import.");
    return { title, text, canonicalUrl: current.toString(), links: extractLinksFromHtml(source, current.toString()) };
  }
  throw new Error("Unable to import this URL.");
}
