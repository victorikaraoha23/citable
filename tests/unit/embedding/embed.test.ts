import { describe, it, expect, beforeEach, vi } from "vitest";

const mockCreate = vi.hoisted(() => vi.fn());

vi.mock("openai", () => ({
  OpenAI: class {
    embeddings = { create: mockCreate };
  },
}));

import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL, embedText, embedTexts } from "@/lib/embedding/embed";

beforeEach(() => mockCreate.mockReset());

describe("embedTexts", () => {
  it("uses the Vercel AI Gateway Gemini embedding model at the existing pgvector dimensions", async () => {
    mockCreate.mockResolvedValueOnce({ data: [{ index: 0, embedding: Array(EMBEDDING_DIMENSIONS).fill(0.1) }] });
    await embedTexts(["a policy paragraph"]);
    expect(mockCreate).toHaveBeenCalledWith({
      model: "google/gemini-embedding-001",
      input: ["a policy paragraph"],
      encoding_format: "float",
      dimensions: 1536,
    });
    expect(EMBEDDING_MODEL).toBe("google/gemini-embedding-001");
  });

  it("returns vectors in input order even if provider results are unordered", async () => {
    mockCreate.mockResolvedValueOnce({ data: [
      { index: 1, embedding: Array(EMBEDDING_DIMENSIONS).fill(0.4) },
      { index: 0, embedding: Array(EMBEDDING_DIMENSIONS).fill(0.1) },
    ] });
    const result = await embedTexts(["first", "second"]);
    expect(mockCreate).toHaveBeenCalledWith({
      model: EMBEDDING_MODEL,
      input: ["first", "second"],
      encoding_format: "float",
      dimensions: 1536,
    });
    expect(result).toEqual([Array(EMBEDDING_DIMENSIONS).fill(0.1), Array(EMBEDDING_DIMENSIONS).fill(0.4)]);
  });

  it("rejects empty batches and empty entries", async () => {
    await expect(embedTexts([])).rejects.toThrow(/non-empty/i);
    await expect(embedTexts(["ok", " "])).rejects.toThrow(/non-empty/i);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("rejects missing, invalid, or inconsistent vectors", async () => {
    mockCreate.mockResolvedValueOnce({ data: [{ index: 0, embedding: Array(EMBEDDING_DIMENSIONS).fill(0.1) }] });
    await expect(embedTexts(["a", "b"])).rejects.toThrow(/incomplete/i);
    const invalid = Array(EMBEDDING_DIMENSIONS).fill(0.1);
    invalid[10] = Number.NaN;
    mockCreate.mockResolvedValueOnce({ data: [{ index: 0, embedding: invalid }] });
    await expect(embedTexts(["a"])).rejects.toThrow(/invalid vector/i);
    mockCreate.mockResolvedValueOnce({ data: [
      { index: 0, embedding: Array(EMBEDDING_DIMENSIONS).fill(0.1) },
      { index: 1, embedding: Array(EMBEDDING_DIMENSIONS - 1).fill(0.2) },
    ] });
    await expect(embedTexts(["a", "b"])).rejects.toThrow(/inconsistent/i);
  });

  it("rejects a consistent vector size that would not fit the existing pgvector column", async () => {
    mockCreate.mockResolvedValueOnce({ data: [{ index: 0, embedding: Array(1024).fill(0.1) }] });
    await expect(embedTexts(["a policy paragraph"])).rejects.toThrow(/requires 1536/i);
  });

  it("supports the single-text helper", async () => {
    mockCreate.mockResolvedValueOnce({ data: [{ index: 0, embedding: Array(EMBEDDING_DIMENSIONS).fill(0.1) }] });
    await expect(embedText("hello world")).resolves.toEqual(Array(EMBEDDING_DIMENSIONS).fill(0.1));
  });
});
