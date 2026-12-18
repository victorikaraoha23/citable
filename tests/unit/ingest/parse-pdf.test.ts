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
    mockPdfParse.mockResolvedValueOnce({ text: "Extracted PDF content" });
    const buffer = Buffer.from("%PDF-1.4 fake pdf");
    const result = await extractTextFromPdf(buffer);
    expect(mockPdfParse).toHaveBeenCalledWith(buffer);
    expect(result).toBe("Extracted PDF content");
  });

  it("throws when pdf-parse fails", async () => {
    mockPdfParse.mockRejectedValueOnce(new Error("corrupt pdf"));
    const buffer = Buffer.from("bad");
    await expect(extractTextFromPdf(buffer)).rejects.toThrow("corrupt pdf");
  });

  it("throws when buffer is empty", async () => {
    await expect(extractTextFromPdf(Buffer.from(""))).rejects.toThrow();
  });
});
