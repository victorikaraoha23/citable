import { getOpenRouterFallbackClient } from "@/lib/llm/provider";

/** @deprecated Use Vercel AI Gateway via provider.ts; OpenRouter is fallback-only. */
function getOpenRouter() {
  return getOpenRouterFallbackClient();
}
export { getOpenRouter };
