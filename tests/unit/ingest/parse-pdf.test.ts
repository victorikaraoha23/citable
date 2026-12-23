import { describe, it, expect, beforeEach, vi } from "vitest";

const mockPdfParse = vi.hoisted(() => vi.fn());

vi.mock("pdf-parse", () => ({
  default: mockPdfParse,
}));

import { extractTextFromPdf } from "@/lib/ingest/parse-pdf";

beforeEach(() => {
  mockPdfParse.mockReset();
});

describe("extractTextFromPdf", () => {
  it("calls pdf-parse with the buffer and returns extracted text", async () => {
    mockPdfParse.mockResolvedValueOnce({ text: "Extracted PDF content", numpages: 1 });
    const buffer = Buffer.from("%PDF-1.4 fake pdf");
    const result = await extractTextFromPdf(buffer);
    expect(mockPdfParse).toHaveBeenCalledWith(buffer, { max: 100 });
    expect(result).toBe("Extracted PDF content");
  });

  it("throws when pdf-parse fails", async () => {
    mockPdfParse.mockRejectedValueOnce(new Error("corrupt pdf"));
    const buffer = Buffer.from("%PDF-1.4 bad");
    await expect(extractTextFromPdf(buffer)).rejects.toThrow("This PDF could not be read. Upload a valid, text-based PDF.");
  });

  it("rejects PDFs over the page limit", async () => {
    mockPdfParse.mockResolvedValueOnce({ text: "content", numpages: 101 });
    await expect(extractTextFromPdf(Buffer.from("%PDF-1.4 fake pdf"))).rejects.toThrow("100 pages");
  });

  it("rejects scanned PDFs without selectable text", async () => {
    mockPdfParse.mockResolvedValueOnce({ text: "   ", numpages: 1 });
    await expect(extractTextFromPdf(Buffer.from("%PDF-1.4 fake pdf"))).rejects.toThrow(/selectable text/i);
  });

  it("throws when buffer is empty", async () => {
    await expect(extractTextFromPdf(Buffer.from(""))).rejects.toThrow();
  });
});
