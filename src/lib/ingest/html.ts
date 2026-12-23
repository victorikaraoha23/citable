import { createRequire } from "node:module";

type HtmlNode = { nodeName: string; tagName?: string; value?: string; childNodes?: HtmlNode[] };
const require = createRequire(import.meta.url);
const { parse } = require("parse5") as { parse: (html: string) => HtmlNode };
const CONTENT_EXCLUSIONS = new Set(["script", "style", "noscript", "nav", "header", "footer", "aside", "form", "svg"]);

function parseHtml(html: string): HtmlNode {
  return parse(html) as unknown as HtmlNode;
}

function findFirst(node: HtmlNode, predicate: (candidate: HtmlNode) => boolean): HtmlNode | null {
  if (predicate(node)) return node;
  for (const child of node.childNodes || []) {
    const found = findFirst(child, predicate);
    if (found) return found;
  }
  return null;
}

function textContent(node: HtmlNode, excluded: ReadonlySet<string> = new Set()): string {
  if (node.nodeName === "#text") return node.value || "";
  if (node.tagName && excluded.has(node.tagName)) return "";
  return (node.childNodes || []).map(child => textContent(child, excluded)).join(" ");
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
