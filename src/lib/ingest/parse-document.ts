import "server-only";
import { detectImageMimeType, detectSourceFileKind, type SourceFileKind } from "./file-kind";
import { getAIGatewayClient, getOpenRouterFallbackClient, withOpenRouterFallback } from "@/lib/llm/provider";

export const MAX_SOURCE_FILE_BYTES = 10 * 1024 * 1024;
const MAX_EXTRACTED_TEXT = 2_000_000;
export const SUPPORTED_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;


async function extractDocx(buffer: Buffer): Promise<string> {
  try {
    const { default: mammoth } = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value.replace(/\s+/g, " ").trim();
  } catch {
    throw new Error("This Word document could not be read. Upload a valid DOCX file.");
  }
}

async function extractImage(buffer: Buffer): Promise<string> {
  const mimeType = detectImageMimeType(buffer);
  const imageUrl = "data:" + mimeType + ";base64," + buffer.toString("base64");
  const prompt = "Extract knowledge faithfully from this image. Transcribe all legible text exactly, preserving headings, labels, numbers, dates, prices, URLs, tables and bullet lists. Describe useful diagrams, screenshots, charts, forms, product images and visual relationships. Preserve table structure in Markdown. Mark unreadable text as [illegible]; never guess. If there is no text, provide a concise factual description of useful visual information. Return only the extracted content.";
  const messages = [{
    role: "user" as const,
    content: [
      { type: "text" as const, text: prompt },
      { type: "image_url" as const, image_url: { url: imageUrl, detail: "high" as const } },
    ],
  }];
  const response = await withOpenRouterFallback(
    async () => (await getAIGatewayClient()).chat.completions.create({ model: process.env.AI_GATEWAY_VISION_MODEL || "google/gemini-2.5-flash-lite", temperature: 0, max_tokens: 5000, messages }),
    async () => getOpenRouterFallbackClient().chat.completions.create({
      model: process.env.OPENROUTER_FALLBACK_CHAT_MODEL || "google/gemini-2.5-flash-lite",
      temperature: 0, max_tokens: 5000, messages,
    }),
  );
  const extracted = response.choices[0]?.message?.content;
  if (typeof extracted !== "string" || !extracted.trim()) throw new Error("The image could not be read. Try a clearer PNG, JPG, or WebP image.");
  return extracted.trim();
}

async function extractOffice(buffer: Buffer): Promise<string> {
  try {
    const { OfficeParser } = await import("officeparser");
    const ast = await OfficeParser.parseOffice(buffer, { extractAttachments: false, ocr: false });
    const markdown = await ast.to("md");
    return markdown.value.trim();
  } catch (error) {
    console.error("Local office parser failed:", error);
    throw new Error("This PowerPoint or Excel document could not be parsed locally. Check that the file is valid and not password-protected.");
  }
}

export async function extractDocument(buffer: Buffer, mimeType: string, filename: string): Promise<{ kind: SourceFileKind; text: string; extractionMethod: string; mimeType: string }> {
  if (!buffer.length || buffer.length > MAX_SOURCE_FILE_BYTES) throw new Error("Source files must be between 1 byte and 10 MB.");
  const kind = detectSourceFileKind(buffer, mimeType, filename);
  let text = "";
  let extractionMethod = "";
  let verifiedMimeType = mimeType;
  if (kind === "pdf") {
    const { extractTextFromPdf } = await import("./parse-pdf");
    text = await extractTextFromPdf(buffer);
    extractionMethod = "pdf-parse";
    verifiedMimeType = "application/pdf";
  } else if (kind === "docx") {
    text = await extractDocx(buffer);
    extractionMethod = "mammoth";
    verifiedMimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  } else if (kind === "office") {
    text = await extractOffice(buffer);
    extractionMethod = "officeparser-local";
    verifiedMimeType = filename.toLowerCase().endsWith(".pptx")
      ? "application/vnd.openxmlformats-officedocument.presentationml.presentation"
      : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  } else if (kind === "image") {
    verifiedMimeType = detectImageMimeType(buffer);
    text = await extractImage(buffer);
    extractionMethod = "gemini-vision-image-extraction";
  }
  if (!text.trim()) throw new Error("No readable text was found in this file.");
  if (text.length > MAX_EXTRACTED_TEXT) throw new Error("The extracted document text is too large to import.");
  return { kind, text, extractionMethod, mimeType: verifiedMimeType };
}
