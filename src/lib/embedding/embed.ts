import { getOpenRouter } from "@/lib/llm/openrouter";

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (!Array.isArray(texts) || texts.length === 0 || texts.some(text => typeof text !== "string" || !text.trim())) {
    throw new Error("At least one non-empty text is required");
  }
  const openai = getOpenRouter();
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: texts,
  });
  if (!Array.isArray(response.data) || response.data.length !== texts.length) {
    throw new Error("Embedding provider returned an incomplete batch");
  }
  const ordered = [...response.data].sort((a, b) => a.index - b.index);
  const vectors = ordered.map(item => item.embedding);
  if (vectors.some(vector => !Array.isArray(vector) || vector.length === 0 || !vector.every(Number.isFinite))) {
    throw new Error("Embedding provider returned an invalid vector");
  }
  const dimensions = vectors[0].length;
  if (vectors.some(vector => vector.length !== dimensions)) {
    throw new Error("Embedding provider returned inconsistent vector dimensions");
  }
  return vectors;
}

export async function embedText(text: string): Promise<number[]> {
  const [vector] = await embedTexts([text]);
  return vector;
}
