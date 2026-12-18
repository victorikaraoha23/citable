import { describe, it, expect } from "vitest";
import { shouldCreateGap } from "@/lib/gaps/detect-gap";

describe("shouldCreateGap", () => {
  it("creates gap when LLM says not covered", () => {
    const result = shouldCreateGap(
      { answer: "", citations: [], confidence: 0.9, covered: false },
      [0.9, 0.8]
    );
    expect(result.isGap).toBe(true);
    expect(result.reason).toBe("not_covered");
  });

  it("creates gap when confidence is below threshold", () => {
    const result = shouldCreateGap(
      { answer: "some answer", citations: [], confidence: 0.2, covered: true },
      [0.9, 0.8]
    );
    expect(result.isGap).toBe(true);
    expect(result.reason).toBe("low_confidence");
  });

  it("creates gap when retrieval scores are weak", () => {
    const result = shouldCreateGap(
      { answer: "some answer", citations: [], confidence: 0.5, covered: true },
      [0.1, 0.2, 0.15]
    );
    expect(result.isGap).toBe(true);
    expect(result.reason).toBe("weak_retrieval");
  });

  it("does not create gap when answer is confident and well-retrieved", () => {
    const result = shouldCreateGap(
      { answer: "some answer", citations: [], confidence: 0.85, covered: true },
      [0.9, 0.8]
    );
    expect(result.isGap).toBe(false);
    expect(result.reason).toBe("");
  });

  it("prioritizes not_covered over low_confidence", () => {
    const result = shouldCreateGap(
      { answer: "", citations: [], confidence: 0.1, covered: false },
      [0.1, 0.2]
    );
    expect(result.isGap).toBe(true);
    expect(result.reason).toBe("not_covered");
  });

  it("handles empty retrieval scores", () => {
    const result = shouldCreateGap(
      { answer: "some answer", citations: [], confidence: 0.9, covered: true },
      []
    );
    expect(result.isGap).toBe(true);
    expect(result.reason).toBe("weak_retrieval");
  });
});
