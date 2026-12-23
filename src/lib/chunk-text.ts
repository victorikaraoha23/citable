export interface TextChunk {
  ordinal: number;
  text: string;
}

export function chunkText(
  text: string,
  maxTokens: number,
  overlap: number
): TextChunk[] {
  if (maxTokens <= 0) {
    throw new Error("maxTokens must be positive");
  }
  if (overlap < 0 || overlap >= maxTokens) {
    throw new Error("overlap must be non-negative and less than maxTokens");
  }

  const normalized = text.trim();
  if (!normalized) return [];
  const words = normalized.split(/\s+/);
  const chunks: TextChunk[] = [];
  let start = 0;
  let ordinal = 0;

  while (start < words.length) {
    const end = Math.min(start + maxTokens, words.length);
    chunks.push({
      ordinal,
      text: words.slice(start, end).join(" "),
    });
    ordinal++;
    if (end >= words.length) break;
    start = end - overlap;
  }

  return chunks;
}
