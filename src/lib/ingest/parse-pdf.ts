import pdfParse from "pdf-parse";

export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  if (!buffer || buffer.length === 0) {
    throw new Error("pdf buffer is required");
  }
  const result = await pdfParse(buffer);
  return result.text || "";
}
