export interface AssessmentConfidenceInput {
  modelConfidence: number;
  covered: boolean;
  hasVerifiedCitations: boolean;
  hasRetrievedEvidence: boolean;
  retrievalScore: number;
}

function clamp(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

/**
 * Confidence describes the coverage assessment, not a calibrated probability.
 * With no retrieved chunks, the system can state with certainty that no indexed
 * evidence was available to answer this request. A model-claimed answer without
 * a verified citation is deliberately capped.
 */
export function calculateAssessmentConfidence(input: AssessmentConfidenceInput): number {
  if (!input.hasRetrievedEvidence) return 1;

  const modelConfidence = clamp(input.modelConfidence);
  if (!input.covered) return modelConfidence;

  if (!input.hasVerifiedCitations) return Math.min(modelConfidence, 0.25);

  const retrievalConfidence = clamp((input.retrievalScore + 1) / 2);
  return Math.min(modelConfidence, retrievalConfidence);
}
