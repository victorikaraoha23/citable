import { OpenAI } from "openai";

function getOpenRouter(): OpenAI {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }
  return new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey,
    timeout: 30000, // 30s connect + read timeout
    maxRetries: 2,
  });
}

export { getOpenRouter };
