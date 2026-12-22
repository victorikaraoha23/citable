import { describe, it, expect, beforeEach, vi } from "vitest";
import { extractSourceText } from "@/lib/ingest/parse-url";

vi.mock("@/lib/ingest/parse-markdown", () => ({
  extractTextFromMarkdown: vi.fn(),
}));
vi.mock("@/lib/ingest/parse-pdf", () => ({
  extractTextFromPdf: vi.fn(),
}));

describe("extractSourceText (url kind)", () => {
  it("throws for url source (must be fetched before parsing)", async () => {
    await expect(extractSourceText("url", "https://example.com")).rejects.toThrow(
      "URL sources must be fetched before parsing"
    );
  });
});
