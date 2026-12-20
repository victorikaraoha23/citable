import { describe, expect, it } from "vitest";
import { summarizeWeeklyBrief } from "@/lib/brief/summarize";

describe("summarizeWeeklyBrief", () => {
  it("counts every gap opened in the period, including drafted and closed gaps", () => {
    const result = summarizeWeeklyBrief([
      { status: "open" },
      { status: "drafted" },
      { status: "closed" },
    ], ["How do refunds work?", "How do refunds work?", "Where can I download invoices?", "Can I change my plan?"], []);

    expect(result.gapsOpened).toBe(3);
    expect(result.gapsClosed).toBe(1);
    expect(result.topQuestions[0]).toEqual({ question: "How do refunds work?", count: 2 });
  });

  it("counts repeated questions across all chat attempts, not just gaps", () => {
    const result = summarizeWeeklyBrief([], ["How do refunds work?", "How do refunds work?", "Where is my invoice?"], []);
    expect(result.topQuestions).toEqual([
      { question: "How do refunds work?", count: 2 },
      { question: "Where is my invoice?", count: 1 },
    ]);
  });

  it("counts only successfully indexed sources", () => {
    const result = summarizeWeeklyBrief([], [], [
      { status: "ready" },
      { status: "failed" },
      { status: "processing" },
      { status: "ready" },
    ]);

    expect(result.newDocs).toBe(2);
  });

  it("returns an empty, zeroed brief when there is no activity", () => {
    expect(summarizeWeeklyBrief([], [], [])).toEqual({
      gapsOpened: 0,
      gapsClosed: 0,
      topQuestions: [],
      newDocs: 0,
    });
  });
});
