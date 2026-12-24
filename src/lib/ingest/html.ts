type HtmlNode = { nodeName: string; tagName?: string; value?: string; childNodes?: HtmlNode[] };

const CONTENT_EXCLUSIONS = new Set(["script", "style", "noscript", "nav", "header", "footer", "aside", "form", "svg"]);
const VOID_ELEMENTS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const ENTITIES: Record<string, string> = {
  amp: "&", apos: "'", copy: "©", gt: ">", hellip: "…", ldquo: "“", lsquo: "‘",
  mdash: "—", nbsp: " ", ndash: "–", quot: '"', rdquo: "”", reg: "®", rsquo: "’", lt: "<",
};

function decodeEntities(value: string): string {
  return value.replace(/&(#(?:x[\da-f]+|\d+)|[a-z][a-z\d]+);?/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const hex = entity[1]?.toLowerCase() === "x";
      const codePoint = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      if (!Number.isFinite(codePoint) || codePoint <= 0 || codePoint > 0x10ffff) return "\uFFFD";
      try { return String.fromCodePoint(codePoint); } catch { return "\uFFFD"; }
    }
    return ENTITIES[entity.toLowerCase()] ?? match;
  });
}

function findTagEnd(html: string, start: number): number {
  let quote = "";
  for (let index = start; index < html.length; index += 1) {
    const char = html[index];
    if (quote) {
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ">") {
      return index;
    }
  }
  return -1;
}

function parseHtml(html: string): HtmlNode {
  const root: HtmlNode = { nodeName: "#document", childNodes: [] };
  const stack: HtmlNode[] = [root];
  let cursor = 0;

  while (cursor < html.length) {
    const parent = stack[stack.length - 1];
    const open = html.indexOf("<", cursor);
    const textEnd = open === -1 ? html.length : open;
    if (textEnd > cursor) {
      parent.childNodes!.push({ nodeName: "#text", value: decodeEntities(html.slice(cursor, textEnd)) });
      cursor = textEnd;
    }
    if (cursor >= html.length) break;

    if (html.startsWith("<!--", cursor)) {
      const commentEnd = html.indexOf("-->", cursor + 4);
      cursor = commentEnd === -1 ? html.length : commentEnd + 3;
      continue;
    }

    const end = findTagEnd(html, cursor + 1);
    if (end === -1) {
      parent.childNodes!.push({ nodeName: "#text", value: "<" });
      cursor += 1;
      continue;
    }

    const tagStart = cursor;
    const rawTag = html.slice(cursor + 1, end);
    const closing = /^\s*\//.test(rawTag);
    const match = rawTag.match(/^\/?([a-z][a-z\d:-]*)\b/i);
    cursor = end + 1;
    if (!match) {
      parent.childNodes!.push({ nodeName: "#text", value: decodeEntities(html.slice(tagStart, cursor)) });
      continue;
    }

    const tagName = match[1].toLowerCase();
    if (closing) {
      for (let index = stack.length - 1; index > 0; index -= 1) {
        if (stack[index].tagName === tagName) {
          stack.length = index;
          break;
        }
      }
      continue;
    }

    const node: HtmlNode = { nodeName: tagName, tagName, childNodes: [] };
    parent.childNodes!.push(node);
    const selfClosing = /\/\s*$/.test(rawTag);
    if (!selfClosing && !VOID_ELEMENTS.has(tagName)) {
      stack.push(node);
      if (tagName === "script" || tagName === "style" || tagName === "textarea" || tagName === "title") {
        const closePattern = new RegExp("</\\s*" + tagName + "\\s*>", "ig");
        closePattern.lastIndex = cursor;
        const closeMatch = closePattern.exec(html);
        const rawEnd = closeMatch ? closeMatch.index : html.length;
        if (rawEnd > cursor) {
          const rawText = html.slice(cursor, rawEnd);
          node.childNodes!.push({ nodeName: "#text", value: tagName === "script" || tagName === "style" ? rawText : decodeEntities(rawText) });
        }
        cursor = closeMatch ? closePattern.lastIndex : html.length;
        stack.pop();
      }
    }
  }

  return root;
}

function findFirst(node: HtmlNode, predicate: (candidate: HtmlNode) => boolean): HtmlNode | null {
  const pending = [node];
  while (pending.length) {
    const current = pending.pop()!;
    if (predicate(current)) return current;
    const children = current.childNodes || [];
    for (let index = children.length - 1; index >= 0; index -= 1) pending.push(children[index]);
  }
  return null;
}

function textContent(node: HtmlNode, excluded: ReadonlySet<string> = new Set()): string {
  const parts: string[] = [];
  const pending = [node];
  while (pending.length) {
    const current = pending.pop()!;
    if (current.nodeName === "#text") {
      parts.push(current.value || "");
      continue;
    }
    if (current.tagName && excluded.has(current.tagName)) continue;
    const children = current.childNodes || [];
    for (let index = children.length - 1; index >= 0; index -= 1) pending.push(children[index]);
  }
  return parts.join(" ");
}

export function extractTextFromHtml(html: string): string {
  if (!html) return "";
  const document = parseHtml(html);
  const body = findFirst(document, node => node.tagName === "body") || document;
  return textContent(body, new Set(["script", "style", "nav", "header", "footer"]))
    .replace(/\s+/g, " ").trim();
}

export function extractPageContentFromHtml(html: string, fallbackTitle: string): { title: string; text: string } {
  const document = parseHtml(html);
  const titleNode = findFirst(document, node => node.tagName === "title");
  const headingNode = findFirst(document, node => node.tagName === "h1");
  const contentNode = findFirst(document, node => node.tagName === "main" || node.tagName === "article");
  const bodyNode = findFirst(document, node => node.tagName === "body") || document;
  const title = (titleNode ? textContent(titleNode) : "").trim()
    || (headingNode ? textContent(headingNode) : "").trim()
    || fallbackTitle;
  const text = textContent(contentNode || bodyNode, CONTENT_EXCLUSIONS).replace(/\s+/g, " ").trim();
  return { title, text };
}


/** Extract same-document anchor targets for bounded, same-origin website crawling. */
export function extractLinksFromHtml(html: string, baseUrl: string): string[] {
  const links = new Set<string>();
  const pattern = /<a\b[^>]*?href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null && links.size < 200) {
    const href = (match[1] ?? match[2] ?? match[3] ?? "").trim();
    if (!href || href.startsWith("#") || /^(?:javascript:|mailto:|tel:|data:)/i.test(href)) continue;
    try {
      const url = new URL(href, baseUrl);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) continue;
      url.hash = "";
      if (url.pathname.length > 512 || url.toString().length > 2048) continue;
      links.add(url.toString());
    } catch { /* Ignore malformed links from untrusted pages. */ }
  }
  return [...links];
}
