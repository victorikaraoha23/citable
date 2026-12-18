export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export interface ScoredChunk {
  id: string;
  score: number;
}

export function retrieveTopK(
  queryEmbedding: number[],
  chunks: Array<{ id: string; embedding: number[] }>,
  k: number
): ScoredChunk[] {
  if (k <= 0 || chunks.length === 0) {
    return [];
  }

  const scored = chunks.map((chunk) => ({
    id: chunk.id,
    score: cosineSimilarity(queryEmbedding, chunk.embedding),
  }));

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, k);
}
