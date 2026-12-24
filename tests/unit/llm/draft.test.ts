import { describe, it, expect, beforeEach, vi } from "vitest";

const mockCreate = vi.hoisted(() => vi.fn());

vi.mock("openai", () => ({
  OpenAI: class {
    chat = {
      completions: {
        create: mockCreate,
      },
    };
  },
}));

import { generateDraft } from "@/lib/llm/draft";

beforeEach(() => {
  mockCreate.mockReset();
});

describe("generateDraft", () => {
  it("returns title, body, and notes from LLM", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              title: "How to export your data",
              body: "You can export your workspace data as a CSV from Settings → Data → Export.",
              notes: "Drafted from closest matching docs; needs review for accuracy.",
            }),
          },
        },
      ],
    });

    const result = await generateDraft(
      "How do I export my data?",
      [
        { id: "c_1", text: "Settings → Data → Export generates a CSV file.", sourceTitle: "Prison Bite", sourceUrl: "https://prisonbite.example/pricing", anchor: "https://prisonbite.example/pricing" },
      ]
    );

    expect(mockCreate).toHaveBeenCalledTimes(1);
    const callArgs = mockCreate.mock.calls[0][0];
    expect(callArgs.messages[1].content).toContain("How do I export my data?");
    expect(callArgs.messages[1].content).toContain('"source": "Prison Bite"');
    expect(callArgs.messages[1].content).toContain("https://prisonbite.example/pricing");
    expect(callArgs).not.toHaveProperty("providerOptions");
    expect(result.title).toBe("How to export your data");
    expect(result.body).toContain("export your workspace data as a CSV");
    expect(result.notes).toContain("needs review");
  });

  it("throws when LLM returns invalid JSON", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: { content: "not json" },
        },
      ],
    });

    await expect(
      generateDraft("test question", [{ id: "c1", text: "chunk" }])
    ).rejects.toThrow();
  });
});
