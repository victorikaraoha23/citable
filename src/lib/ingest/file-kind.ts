export type SourceFileKind = "pdf" | "docx" | "image" | "office";

export function detectSourceFileKind(buffer: Buffer, mimeType: string, filename: string): SourceFileKind {
  const name = filename.toLowerCase();
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") return "pdf";
  if (buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) {
    if (name.endsWith(".docx")) return "docx";
    if (name.endsWith(".pptx") || name.endsWith(".xlsx")) return "office";
  }
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))) return "image";
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image";
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "image";
  throw new Error("The file contents do not match a supported PDF, DOCX, PPTX, XLSX, PNG, JPEG or WebP file (received " + (mimeType || "unknown type") + ").");
}

export function detectImageMimeType(buffer: Buffer): "image/png" | "image/jpeg" | "image/webp" {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))) return "image/png";
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  throw new Error("Unsupported image format.");
}
