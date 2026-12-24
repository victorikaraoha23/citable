import { describe, expect, it } from "vitest";
import { detectImageMimeType, detectSourceFileKind } from "@/lib/ingest/file-kind";
import { normalizeSections } from "@/lib/ingest/sections";

describe("source file detection", () => {
  it("detects PDFs from their signature, not the filename or MIME type", () => {
    expect(detectSourceFileKind(Buffer.from("%PDF-1.7"), "text/plain", "document.bin")).toBe("pdf");
  });

  it("detects DOCX only when the ZIP signature and extension agree", () => {
    expect(detectSourceFileKind(Buffer.from([0x50, 0x4b, 0x03, 0x04]), "application/zip", "policy.docx")).toBe("docx");
    expect(() => detectSourceFileKind(Buffer.from([0x50, 0x4b, 0x03, 0x04]), "application/zip", "archive.zip")).toThrow();
  });

  it("detects PNG, JPEG and WebP signatures", () => {
    expect(detectSourceFileKind(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]), "image/png", "image.png")).toBe("image");
    expect(detectSourceFileKind(Buffer.from([0xff,0xd8,0xff,0xe0]), "image/jpeg", "image.jpg")).toBe("image");
    expect(detectSourceFileKind(Buffer.from("RIFF0000WEBP"), "image/webp", "image.webp")).toBe("image");
  });

  it("derives the vision MIME type from bytes, not the browser header", () => {
    expect(detectImageMimeType(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))).toBe("image/png");
    expect(detectImageMimeType(Buffer.from([0xff,0xd8,0xff,0xe0]))).toBe("image/jpeg");
    expect(detectImageMimeType(Buffer.from("RIFF0000WEBP"))).toBe("image/webp");
  });

  it("rejects unsupported or spoofed content", () => {
    expect(() => detectSourceFileKind(Buffer.from("<html>"), "application/pdf", "fake.pdf")).toThrow(/do not match/);
  });
});

describe("section normalization", () => {
  it("preserves Markdown heading paths and section order", () => {
    const sections = normalizeSections("# Refunds\nRefunds are available.\n## Exceptions\nGift cards are excluded.\n# Shipping\nOrders ship in 2 days.");
    expect(sections).toHaveLength(3);
    expect(sections[0]).toMatchObject({ ordinal: 0, title: "Refunds", headingPath: ["Refunds"], content: "Refunds are available." });
    expect(sections[1]).toMatchObject({ ordinal: 1, title: "Exceptions", headingPath: ["Refunds", "Exceptions"], content: "Gift cards are excluded." });
    expect(sections[2]).toMatchObject({ ordinal: 2, title: "Shipping", headingPath: ["Shipping"], content: "Orders ship in 2 days." });
  });

  it("returns no sections for empty content and bounds very long sections", () => {
    expect(normalizeSections("  \n ")).toEqual([]);
    const sections = normalizeSections("x".repeat(80_001));
    expect(sections.length).toBeGreaterThan(1);
    expect(sections.every((section) => section.content.length <= 40_000)).toBe(true);
  });

  it("rejects documents that expand beyond the section limit", () => {
    const content = Array.from({ length: 251 }, (_, index) => `## Section ${index}\ntext`).join("\n");
    expect(() => normalizeSections(content)).toThrow(/too many sections/);
  });
});
