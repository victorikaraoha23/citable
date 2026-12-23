import pdfParse from "pdf-parse";

export const MAX_PDF_BYTES = 4 * 1024 * 1024;
export const MAX_PDF_PAGES = 100;
export const MAX_EXTRACTED_TEXT = 2_000_000;

export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  if (!buffer || buffer.length === 0) throw new Error("Choose a PDF file to import.");
  if (buffer.length > MAX_PDF_BYTES) throw new Error("PDF files must be 4 MB or smaller.");
  if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") throw new Error("The uploaded file is not a valid PDF.");
  let result: Awaited<ReturnType<typeof pdfParse>>;
  try {
    result = await pdfParse(buffer, { max: MAX_PDF_PAGES });
  } catch {
    throw new Error("This PDF could not be read. Upload a valid, text-based PDF.");
  }
  if (result.numpages > MAX_PDF_PAGES) throw new Error(`PDFs are limited to ${MAX_PDF_PAGES} pages.`);
  const text = (result.text || "").replace(/\s+/g, " ").trim();
  if (!text) throw new Error("This PDF has no selectable text. Scanned PDFs are not supported yet.");
  if (text.length > MAX_EXTRACTED_TEXT) throw new Error("The extracted PDF text is too large to import.");
  return text;
}
