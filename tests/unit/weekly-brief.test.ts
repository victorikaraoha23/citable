import { describe, expect, it } from "vitest";
import { summarizeWeeklyBrief } from "@/lib/brief/summarize";

describe("summarizeWeeklyBrief", () => {
  it("counts every gap opened in the period, including drafted and closed gaps", () => {
    const result = summarizeWeeklyBrief([
      { status: "open", questionText: "How do refunds work?" },
      { status: "drafted", questionText: "How do refunds work?" },
      { status: "closed", questionText: "Where can I download invoices?" },
    ], []);

    expect(result.gapsOpened).toBe(3);
    expect(result.gapsClosed).toBe(1);
    expect(result.topQuestions[0]).toEqual({ question: "How do refunds work?", count: 2 });
  });

  it("counts only successfully indexed sources", () => {
    const result = summarizeWeeklyBrief([], [
      { status: "ready" },
      { status: "failed" },
      { status: "processing" },
      { status: "ready" },
    ]);

    expect(result.newDocs).toBe(2);
  });

  it("returns an empty, zeroed brief when there is no activity", () => {
    expect(summarizeWeeklyBrief([], [])).toEqual({
      gapsOpened: 0,
      gapsClosed: 0,
      topQuestions: [],
      newDocs: 0,
    });
  });
});
