import { load } from "cheerio";

export function extractTextFromHtml(html: string): string {
  if (!html) return "";
  const $ = load(html);
  $("script, style, nav, header, footer").remove();
  return $("body").text().trim() || $("*").text().trim();
}
