import "server-only";
import { OpenAI } from "openai";
import { getVercelOidcToken } from "@vercel/oidc";

export const AI_GATEWAY_BASE_URL = "https://ai-gateway.vercel.sh/v1";
export const DEFAULT_CHAT_MODEL = "google/gemini-2.5-flash-lite";
export const DEFAULT_VISION_MODEL = "google/gemini-2.5-flash-lite";
// Gemini Embedding 001 is eligible for AI Gateway's free tier and supports
// Matryoshka output dimensions, allowing a drop-in 1536-dimensional index.
export const DEFAULT_EMBEDDING_MODEL = "google/gemini-embedding-001";

export function getChatModel(): string {
  return process.env.AI_GATEWAY_CHAT_MODEL || DEFAULT_CHAT_MODEL;
}
export function getVisionModel(): string {
  return process.env.AI_GATEWAY_VISION_MODEL || DEFAULT_VISION_MODEL;
}
export function getEmbeddingModel(): string {
  return process.env.AI_GATEWAY_EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;
}

/** Resolve OIDC credentials per invocation; Vercel rotates them. */
export async function getAIGatewayClient(): Promise<OpenAI> {
  let apiKey = process.env.AI_GATEWAY_API_KEY;
  if (!apiKey) {
    try {
      apiKey = await getVercelOidcToken();
    } catch {
      throw Object.assign(new Error("Vercel AI Gateway authentication is missing. Set AI_GATEWAY_API_KEY locally or run vercel env pull to load a Vercel OIDC token."), { status: 401 });
    }
  }
  if (!apiKey) {
    throw Object.assign(new Error("Vercel AI Gateway authentication is missing. Set AI_GATEWAY_API_KEY locally or enable Vercel OIDC for this project."), { status: 401 });
  }
  return new OpenAI({ baseURL: AI_GATEWAY_BASE_URL, apiKey, timeout: 45000, maxRetries: 1 });
}

export function getOpenRouterFallbackClient(): OpenAI {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OpenRouter fallback is enabled but OPENROUTER_API_KEY is not configured.");
  return new OpenAI({ baseURL: "https://openrouter.ai/api/v1", apiKey, timeout: 30000, maxRetries: 1 });
}

export function shouldUseOpenRouterFallback(error: unknown): boolean {
  if (!error || typeof error !== "object") return true;
  const status = "status" in error ? (error as { status?: unknown }).status : undefined;
  if (typeof status !== "number") return true;
  return status === 408 || status === 409 || status === 429 || status >= 500;
}

/** OpenRouter is opt-in: do not silently move private workspace data to another provider. */
export async function withOpenRouterFallback<T>(primary: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
  try {
    return await primary();
  } catch (error) {
    if (process.env.OPENROUTER_FALLBACK_ENABLED !== "true" || !process.env.OPENROUTER_API_KEY || !shouldUseOpenRouterFallback(error)) {
      throw error;
    }
    const status = error && typeof error === "object" && "status" in error
      ? (error as { status?: unknown }).status
      : "network";
    console.warn("Vercel AI Gateway request failed; attempting configured OpenRouter fallback.", { status });
    return fallback();
  }
}
