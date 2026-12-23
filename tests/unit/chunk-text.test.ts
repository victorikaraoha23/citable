import { describe, it, expect } from "vitest";
import { chunkText } from "@/lib/chunk-text";

describe("chunkText", () => {
  it("returns no chunks for empty or whitespace-only content", () => {
    expect(chunkText("", 100, 10)).toEqual([]);
    expect(chunkText("   \n\t  ", 100, 10)).toEqual([]);
  });

  it("normalizes repeated whitespace without creating empty chunk tokens", () => {
    const result = chunkText("  alpha  \n beta\t gamma  ", 2, 0);
    expect(result.map(chunk => chunk.text)).toEqual(["alpha beta", "gamma"]);
  });

  it("returns a single chunk when text is shorter than maxTokens", () => {
    const result = chunkText("hello world", 100, 10);
    expect(result).toHaveLength(1);
    expect(result[0].text).toBe("hello world");
    expect(result[0].ordinal).toBe(0);
  });

  it("splits text into overlapping chunks when longer than maxTokens", () => {
    const result = chunkText("a b c d e f g h i j", 3, 1);
    expect(result).toHaveLength(5);
    expect(result[0].text).toBe("a b c");
    expect(result[1].text).toBe("c d e");
    expect(result[2].text).toBe("e f g");
    expect(result[3].text).toBe("g h i");
    expect(result[4].text).toBe("i j");
  });

  it("throws when maxTokens is zero or negative", () => {
    expect(() => chunkText("hello", 0, 1)).toThrow();
    expect(() => chunkText("hello", -1, 1)).toThrow();
  });

  it("throws when overlap is greater than or equal to maxTokens", () => {
    expect(() => chunkText("hello", 5, 5)).toThrow();
    expect(() => chunkText("hello", 5, 6)).toThrow();
  });

  it("assigns sequential ordinals to chunks", () => {
    const result = chunkText("one two three four five six", 2, 0);
    expect(result.map((c) => c.ordinal)).toEqual([0, 1, 2]);
  });
});
