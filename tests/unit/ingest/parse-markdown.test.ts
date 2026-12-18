import { describe, it, expect } from "vitest";
import { extractTextFromMarkdown } from "@/lib/ingest/parse-markdown";

describe("extractTextFromMarkdown", () => {
  it("returns the markdown content unchanged", () => {
    const content = "# Hello\n\nSome *content* here.";
    expect(extractTextFromMarkdown(content)).toBe(content);
  });

  it("returns empty string for empty input", () => {
    expect(extractTextFromMarkdown("")).toBe("");
  });
});
