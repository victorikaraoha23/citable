import { describe, it, expect } from "vitest";
import { cosineSimilarity, retrieveTopK } from "@/lib/retrieval/similarity";

describe("cosineSimilarity", () => {
  it("returns 1 for identical vectors", () => {
    const v = [1, 2, 3];
    expect(cosineSimilarity(v, v)).toBeCloseTo(1, 5);
  });

  it("returns 0 for orthogonal vectors", () => {
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0, 5);
  });

  it("returns -1 for opposite vectors", () => {
    expect(cosineSimilarity([1, 0], [-1, 0])).toBeCloseTo(-1, 5);
  });

  it("handles zero vectors gracefully", () => {
    expect(cosineSimilarity([0, 0], [1, 2])).toBe(0);
    expect(cosineSimilarity([1, 2], [0, 0])).toBe(0);
  });
});

describe("retrieveTopK", () => {
  const chunks = [
    { id: "c1", embedding: [1, 0, 0] },
    { id: "c2", embedding: [0, 1, 0] },
    { id: "c3", embedding: [1, 1, 0] },
    { id: "c4", embedding: [0, 0, 1] },
  ];

  it("returns top-k chunks by similarity", () => {
    const result = retrieveTopK([1, 0, 0], chunks, 2);
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe("c1");
    expect(result[0].score).toBeCloseTo(1, 5);
  });

  it("returns all chunks when k exceeds chunk count", () => {
    const result = retrieveTopK([1, 0, 0], chunks, 10);
    expect(result).toHaveLength(4);
  });

  it("returns empty array for empty chunks", () => {
    const result = retrieveTopK([1, 0, 0], [], 5);
    expect(result).toHaveLength(0);
  });

  it("returns empty array when k is 0", () => {
    const result = retrieveTopK([1, 0, 0], chunks, 0);
    expect(result).toHaveLength(0);
  });
});
