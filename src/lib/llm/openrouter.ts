import { OpenAI } from "openai";

function getOpenRouter(): OpenAI {
  return new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
  });
}

export { getOpenRouter };
