import {
  getAIGatewayClient,
  getEmbeddingModel,
  getOpenRouterFallbackClient,
  withOpenRouterFallback,
} from "@/lib/llm/provider";

export const EMBEDDING_MODEL = getEmbeddingModel();
export const EMBEDDING_DIMENSIONS = 1536;

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (!Array.isArray(texts) || texts.length === 0 || texts.some(text => typeof text !== "string" || !text.trim())) {
    throw new Error("At least one non-empty text is required");
  }
  const response = await withOpenRouterFallback(
    async () => (await getAIGatewayClient()).embeddings.create({
      model: getEmbeddingModel(),
      input: texts,
      encoding_format: "float",
      // AI Gateway maps this OpenAI-compatible field to the provider's
      // dimensionality option. Keep it aligned with pgvector(1536).
      dimensions: EMBEDDING_DIMENSIONS,
    }),
    async () => getOpenRouterFallbackClient().embeddings.create({
      model: process.env.OPENROUTER_FALLBACK_EMBEDDING_MODEL || "openai/text-embedding-3-small",
      input: texts, encoding_format: "float",
      dimensions: EMBEDDING_DIMENSIONS,
    }),
  );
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
  if (dimensions !== EMBEDDING_DIMENSIONS) {
    throw new Error("Embedding model returned " + dimensions + " dimensions; Citable requires " + EMBEDDING_DIMENSIONS + ". Change the model only with a planned re-index migration.");
  }
  return vectors;
}

export async function embedText(text: string): Promise<number[]> {
  const [vector] = await embedTexts([text]);
  return vector;
}
