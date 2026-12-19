const CONFIDENCE_THRESHOLD = 0.4; // Below this, the bot isn't confident enough to answer
const RETRIEVAL_THRESHOLD = 0.3; // Cosine similarity below this means weak retrieval

export interface GapResult {
  isGap: boolean;
  reason: string;
}

export interface AnswerResult {
  answer: string;
  citations: Array<{ chunkId: string; sourceId: string; quote: string }>;
  confidence: number;
  covered: boolean;
}

export function shouldCreateGap(
  answer: AnswerResult,
  retrievalScores: number[]
): GapResult {
  if (!answer.covered) {
    return { isGap: true, reason: "not_covered" };
  }

  if (answer.confidence < CONFIDENCE_THRESHOLD) {
    return { isGap: true, reason: "low_confidence" };
  }

  if (retrievalScores.length === 0 || Math.max(...retrievalScores) < RETRIEVAL_THRESHOLD) {
    return { isGap: true, reason: "weak_retrieval" };
  }

  return { isGap: false, reason: "" };
}
