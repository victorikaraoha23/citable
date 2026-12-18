import { OpenAI } from "openai";

function getOpenAI(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

export async function embedText(text: string): Promise<number[]> {
  if (!text) {
    throw new Error("text is required");
  }
  const openai = getOpenAI();
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });
  const vector = response.data[0]?.embedding;
  if (!vector) {
    throw new Error("embedding not returned");
  }
  return vector;
}
