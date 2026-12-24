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

import { generateAnswer } from "@/lib/llm/answer";

beforeEach(() => {
  mockCreate.mockReset();
});

describe("generateAnswer", () => {
  it("returns answer, citations, confidence, and covered from LLM without forcing ZDR", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              answer: "You can export data as CSV from Settings → Data.",
              citations: [
                {
                  chunkId: "c_1",
                  sourceId: "s_1",
                  quote: "Settings → Data → Export generates a CSV",
                },
              ],
              confidence: 0.95,
              covered: true,
            }),
          },
        },
      ],
    });

    const result = await generateAnswer(
      "How do I export my data?",
      [
        { id: "c_1", text: "Settings → Data → Export generates a CSV file.", sourceTitle: "Prison Bite", sourceUrl: "https://prisonbite.example/pricing", anchor: "https://prisonbite.example/pricing" },
      ]
    );

    expect(mockCreate).toHaveBeenCalledTimes(1);
    const callArgs = mockCreate.mock.calls[0][0];
    expect(callArgs.model).toBe("google/gemini-2.5-flash-lite");
    expect(callArgs).not.toHaveProperty("providerOptions");
    expect(callArgs.messages[1].content).toContain("How do I export my data?");
    expect(callArgs.messages[1].content).toContain("Settings → Data → Export");
    expect(callArgs.messages[1].content).toContain("Source: Prison Bite");
    expect(callArgs.messages[1].content).toContain("https://prisonbite.example/pricing");
    expect(result.answer).toBe("You can export data as CSV from Settings → Data.");
    expect(result.citations).toHaveLength(1);
    expect(result.confidence).toBe(0.95);
    expect(result.covered).toBe(true);
  });

  it("returns covered=false when LLM says not covered", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              answer: "",
              citations: [],
              confidence: 0.2,
              covered: false,
            }),
          },
        },
      ],
    });

    const result = await generateAnswer("What is the meaning of life?", []);
    expect(result.covered).toBe(false);
    expect(result.confidence).toBeLessThan(0.4);
    expect(result.citations).toHaveLength(0);
  });


  it("keeps a non-zero confidence in an uncovered evidence assessment", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ answer: "", citations: [], confidence: 0.88, covered: false }) } }],
    });

    const result = await generateAnswer("Does this policy cover international returns?", [
      { id: "c_2", text: "Returns are accepted within 30 days for domestic orders." },
    ]);

    expect(result.covered).toBe(false);
    expect(result.confidence).toBe(0.88);
    expect(mockCreate.mock.calls[0][0].messages[0].content).toContain("Do not automatically return zero just because covered=false");
  });

  it("throws when LLM returns invalid JSON", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: { content: "not json at all" },
        },
      ],
    });

    await expect(
      generateAnswer("test question", [{ id: "c1", text: "some chunk" }])
    ).rejects.toThrow();
  });
});
