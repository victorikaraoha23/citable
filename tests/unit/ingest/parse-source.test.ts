import { describe, it, expect, beforeEach, vi } from "vitest";

const mockMarkdown = vi.hoisted(() => vi.fn());
const mockPdf = vi.hoisted(() => vi.fn());

vi.mock("@/lib/ingest/parse-markdown", () => ({
  extractTextFromMarkdown: mockMarkdown,
}));
vi.mock("@/lib/ingest/parse-pdf", () => ({
  extractTextFromPdf: mockPdf,
}));

import { extractSourceText } from "@/lib/ingest/parse-source";

beforeEach(() => {
  mockMarkdown.mockReset();
  mockPdf.mockReset();
});

describe("extractSourceText", () => {
  it("parses markdown source", async () => {
    mockMarkdown.mockReturnValue("parsed markdown");
    const result = await extractSourceText("md", "# Hello");
    expect(mockMarkdown).toHaveBeenCalledWith("# Hello");
    expect(result).toBe("parsed markdown");
  });

  it("parses pdf source", async () => {
    mockPdf.mockResolvedValue("parsed pdf");
    const buffer = Buffer.from("fake");
    const result = await extractSourceText("pdf", buffer);
    expect(mockPdf).toHaveBeenCalledWith(buffer);
    expect(result).toBe("parsed pdf");
  });

  it("returns draft content as-is", async () => {
    const result = await extractSourceText("draft", "my draft content");
    expect(result).toBe("my draft content");
  });

  it("throws for url source (must be fetched first)", async () => {
    await expect(extractSourceText("url", "https://example.com")).rejects.toThrow(
      "URL sources must be fetched before parsing"
    );
  });

  it("throws for unknown kind", async () => {
    await expect(extractSourceText("unknown" as any, "content")).rejects.toThrow(
      "Unsupported source kind: unknown"
    );
  });
});
