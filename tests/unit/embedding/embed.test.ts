import { describe, it, expect, beforeEach, vi } from "vitest";

const mockCreate = vi.hoisted(() => vi.fn());

vi.mock("openai", () => ({
  OpenAI: class {
    embeddings = { create: mockCreate };
  },
}));

import { EMBEDDING_MODEL, embedText, embedTexts } from "@/lib/embedding/embed";

beforeEach(() => mockCreate.mockReset());

describe("embedTexts", () => {
  it("uses OpenRouter's provider-qualified embedding model and requests float vectors", async () => {
    mockCreate.mockResolvedValueOnce({ data: [{ index: 0, embedding: [0.1, 0.2] }] });
    await embedTexts(["a policy paragraph"]);
    expect(mockCreate).toHaveBeenCalledWith({
      model: "openai/text-embedding-3-small",
      input: ["a policy paragraph"],
      encoding_format: "float",
    });
    expect(EMBEDDING_MODEL).toBe("openai/text-embedding-3-small");
  });

  it("returns vectors in input order even if provider results are unordered", async () => {
    mockCreate.mockResolvedValueOnce({ data: [
      { index: 1, embedding: [0.4, 0.5] },
      { index: 0, embedding: [0.1, 0.2] },
    ] });
    const result = await embedTexts(["first", "second"]);
    expect(mockCreate).toHaveBeenCalledWith({
      model: EMBEDDING_MODEL,
      input: ["first", "second"],
      encoding_format: "float",
    });
    expect(result).toEqual([[0.1, 0.2], [0.4, 0.5]]);
  });

  it("rejects empty batches and empty entries", async () => {
    await expect(embedTexts([])).rejects.toThrow(/non-empty/i);
    await expect(embedTexts(["ok", " "])).rejects.toThrow(/non-empty/i);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("rejects missing, invalid, or inconsistent vectors", async () => {
    mockCreate.mockResolvedValueOnce({ data: [{ index: 0, embedding: [0.1] }] });
    await expect(embedTexts(["a", "b"])).rejects.toThrow(/incomplete/i);
    mockCreate.mockResolvedValueOnce({ data: [{ index: 0, embedding: [0.1, Number.NaN] }] });
    await expect(embedTexts(["a"])).rejects.toThrow(/invalid vector/i);
    mockCreate.mockResolvedValueOnce({ data: [{ index: 0, embedding: [0.1] }, { index: 1, embedding: [0.1, 0.2] }] });
    await expect(embedTexts(["a", "b"])).rejects.toThrow(/inconsistent/i);
  });

  it("supports the single-text helper", async () => {
    mockCreate.mockResolvedValueOnce({ data: [{ index: 0, embedding: [0.1, 0.2] }] });
    await expect(embedText("hello world")).resolves.toEqual([0.1, 0.2]);
  });
});
