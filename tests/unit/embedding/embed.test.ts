import { describe, it, expect, beforeEach, vi } from "vitest";

const mockCreate = vi.hoisted(() => vi.fn());

vi.mock("openai", () => ({
  OpenAI: class {
    embeddings = {
      create: mockCreate,
    };
  },
}));

import { embedText } from "@/lib/embedding/embed";

beforeEach(() => {
  mockCreate.mockReset();
});

describe("embedText", () => {
  it("returns embedding vector from OpenAI", async () => {
    mockCreate.mockResolvedValueOnce({
      data: [{ embedding: [0.1, 0.2, 0.3] }],
    });
    const result = await embedText("hello world");
    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(result).toEqual([0.1, 0.2, 0.3]);
  });

  it("throws when OpenAI returns no data", async () => {
    mockCreate.mockResolvedValueOnce({ data: [] });
    await expect(embedText("hello")).rejects.toThrow();
  });
});
