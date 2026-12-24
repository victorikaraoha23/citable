import "server-only";
import { createRequire } from "node:module";
import path from "node:path";
import { detectImageMimeType, detectSourceFileKind, type SourceFileKind } from "./file-kind";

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
  const { createWorker } = await import("tesseract.js");
  // Turbopack can rewrite import.meta.url to a numeric module id in server bundles.
  // Anchor resolution to the deployed application root instead.
  const require = createRequire(path.join(process.cwd(), "package.json"));
  const dataPackage = require.resolve("@tesseract.js-data/eng");
  const langPath = path.join(path.dirname(dataPackage), "4.0.0");
  const worker = await createWorker("eng", 1, {
    langPath,
    gzip: true,
    corePath: require.resolve("tesseract.js-core/tesseract-core.wasm.js"),
    cacheMethod: "none",
    logger: () => undefined,
  });
  try {
    const result = await worker.recognize(buffer);
    const text = result.data.text.trim();
    if (!text) throw new Error("No readable text could be extracted from this image. The local OCR engine found no text.");
    return text;
  } finally {
    await worker.terminate();
  }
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
    extractionMethod = "tesseract-js-local-ocr";
  }
  if (!text.trim()) throw new Error("No readable text was found in this file.");
  if (text.length > MAX_EXTRACTED_TEXT) throw new Error("The extracted document text is too large to import.");
  return { kind, text, extractionMethod, mimeType: verifiedMimeType };
}
