import { describe, it, expect, beforeEach, vi } from "vitest";

const mockCreate = vi.hoisted(() => vi.fn());

vi.mock("openai", () => ({
  OpenAI: class {
    chat = {
      completions: {
        create: mockCreate,
      },
    };
    embeddings = {
      create: mockCreate,
    };
  },
}));

import { getOpenRouter } from "@/lib/llm/openrouter";

beforeEach(() => {
  mockCreate.mockReset();
});

describe("getOpenRouter", () => {
  it("returns an OpenAI client configured for OpenRouter", () => {
    const client = getOpenRouter();
    expect(client).toBeDefined();
    expect(client.chat.completions.create).toBe(mockCreate);
    expect(client.embeddings.create).toBe(mockCreate);
  });
});
