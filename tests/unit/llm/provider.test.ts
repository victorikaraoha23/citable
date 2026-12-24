import { describe, it, expect, beforeEach, vi } from "vitest";

const mockGetToken = vi.hoisted(() => vi.fn());
const mockConstruct = vi.hoisted(() => vi.fn());

vi.mock("@vercel/oidc", () => ({ getVercelOidcToken: mockGetToken }));
vi.mock("openai", () => ({
  OpenAI: class {
    constructor(options: unknown) { mockConstruct(options); }
  },
}));

import {
  AI_GATEWAY_BASE_URL,
  DEFAULT_CHAT_MODEL,
  DEFAULT_VISION_MODEL,
  DEFAULT_EMBEDDING_MODEL,
  getAIGatewayClient,
  shouldUseOpenRouterFallback,
  withOpenRouterFallback,
} from "@/lib/llm/provider";

beforeEach(() => {
  mockGetToken.mockReset();
  mockConstruct.mockReset();
  process.env.AI_GATEWAY_API_KEY = "test-gateway-key";
  process.env.OPENROUTER_API_KEY = "test-openrouter-key";
  process.env.OPENROUTER_FALLBACK_ENABLED = "false";
});

describe("Vercel AI Gateway provider", () => {
  it("uses configurable defaults, including the free-tier eligible embedding model", () => {
    expect(DEFAULT_CHAT_MODEL).toBe("google/gemini-2.5-flash-lite");
    expect(DEFAULT_VISION_MODEL).toBe("google/gemini-2.5-flash-lite");
    expect(DEFAULT_EMBEDDING_MODEL).toBe("google/gemini-embedding-001");
  });

  it("creates the primary client against AI Gateway", async () => {
    await getAIGatewayClient();
    expect(mockConstruct).toHaveBeenCalledWith(expect.objectContaining({
      baseURL: AI_GATEWAY_BASE_URL,
      apiKey: "test-gateway-key",
    }));
    expect(mockGetToken).not.toHaveBeenCalled();
  });

  it("resolves a fresh OIDC token when no API key is configured", async () => {
    delete process.env.AI_GATEWAY_API_KEY;
    mockGetToken.mockResolvedValueOnce("rotating-oidc-token");
    await getAIGatewayClient();
    expect(mockGetToken).toHaveBeenCalledTimes(1);
    expect(mockConstruct).toHaveBeenCalledWith(expect.objectContaining({
      apiKey: "rotating-oidc-token",
      baseURL: AI_GATEWAY_BASE_URL,
    }));
  });
});

describe("OpenRouter fallback policy", () => {
  it("allows fallback only for retryable provider failures", () => {
    expect(shouldUseOpenRouterFallback({ status: 429 })).toBe(true);
    expect(shouldUseOpenRouterFallback({ status: 503 })).toBe(true);
    expect(shouldUseOpenRouterFallback({ status: 401 })).toBe(false);
    expect(shouldUseOpenRouterFallback({ status: 402 })).toBe(false);
    expect(shouldUseOpenRouterFallback({ status: 400 })).toBe(false);
  });

  it("keeps fallback disabled by default", async () => {
    const fallback = vi.fn().mockResolvedValue("fallback");
    await expect(withOpenRouterFallback(
      async () => { throw { status: 503 }; },
      fallback,
    )).rejects.toMatchObject({ status: 503 });
    expect(fallback).not.toHaveBeenCalled();
  });

  it("uses OpenRouter only when explicitly enabled and the primary is retryably unavailable", async () => {
    process.env.OPENROUTER_FALLBACK_ENABLED = "true";
    const fallback = vi.fn().mockResolvedValue("fallback");
    await expect(withOpenRouterFallback(
      async () => { throw { status: 429 }; },
      fallback,
    )).resolves.toBe("fallback");
    expect(fallback).toHaveBeenCalledOnce();
  });

  it("does not fall back when the fallback credential is missing", async () => {
    process.env.OPENROUTER_FALLBACK_ENABLED = "true";
    delete process.env.OPENROUTER_API_KEY;
    const fallback = vi.fn().mockResolvedValue("fallback");
    await expect(withOpenRouterFallback(
      async () => { throw { status: 503 }; },
      fallback,
    )).rejects.toMatchObject({ status: 503 });
    expect(fallback).not.toHaveBeenCalled();
  });
});
