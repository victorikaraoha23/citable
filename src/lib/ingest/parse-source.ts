import { extractTextFromMarkdown } from "./parse-markdown";
import { extractTextFromPdf } from "./parse-pdf";

export async function extractSourceText(
  kind: string,
  content: string | Buffer
): Promise<string> {
  switch (kind) {
    case "md":
      return extractTextFromMarkdown(content as string);
    case "pdf":
      return extractTextFromPdf(content as Buffer);
    case "draft":
      return content as string;
    case "url":
      throw new Error("URL sources must be fetched before parsing");
    default:
      throw new Error(`Unsupported source kind: ${kind}`);
  }
}
