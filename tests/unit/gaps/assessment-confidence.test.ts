import { describe, expect, it } from "vitest";
import { calculateAssessmentConfidence } from "@/lib/gaps/assessment-confidence";

describe("calculateAssessmentConfidence", () => {
  it("uses the model's coverage assessment for a genuine gap", () => {
    expect(calculateAssessmentConfidence({ modelConfidence: 0.87, covered: false, hasVerifiedCitations: false, hasRetrievedEvidence: true, retrievalScore: 0.72 })).toBe(0.87);
  });

  it("reports full confidence when no indexed evidence was retrieved", () => {
    expect(calculateAssessmentConfidence({ modelConfidence: 0, covered: false, hasVerifiedCitations: false, hasRetrievedEvidence: false, retrievalScore: 0 })).toBe(1);
  });

  it("caps an answer assessment when its citations cannot be verified", () => {
    expect(calculateAssessmentConfidence({ modelConfidence: 0.96, covered: true, hasVerifiedCitations: false, hasRetrievedEvidence: true, retrievalScore: 0.9 })).toBe(0.25);
  });

  it("caps a supported answer by retrieval evidence", () => {
    expect(calculateAssessmentConfidence({ modelConfidence: 0.96, covered: true, hasVerifiedCitations: true, hasRetrievedEvidence: true, retrievalScore: 0.6 })).toBe(0.8);
  });
});
