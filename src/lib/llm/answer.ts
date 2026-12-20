import { getOpenRouter } from "@/lib/llm/openrouter";

const SYSTEM_PROMPT = `You answer questions using ONLY the provided source chunks.

Rules:
- If the chunks do not explicitly support an answer, return an empty answer, covered: false, confidence: 0, and no citations.
- Every citation must reference a supplied chunk ID and quote an exact, contiguous substring from that chunk.
- Do not return source IDs; the application resolves them.
- Never invent facts, URLs, policies, or citations.
- Keep answers short and direct.
- Return valid JSON only.

Response format:
{
  "answer": "string",
  "citations": [{ "chunkId": "string", "quote": "exact source text" }],
  "confidence": 0.0,
  "covered": false
}`;

export interface AnswerResult {
  answer: string;
  citations: Array<{ chunkId: string; sourceId: string; quote: string }>;
  confidence: number;
  covered: boolean;
}

export interface SourceChunk {
  id: string;
  text: string;
  sourceId?: string;
}

export async function generateAnswer(question: string, chunks: SourceChunk[]): Promise<AnswerResult> {
  if (chunks.length === 0) {
    return { answer: "", citations: [], confidence: 0, covered: false };
  }

  const context = chunks.map((chunk) => `[chunk_id=${chunk.id}]\n${chunk.text}`).join("\n\n");
  const openai = getOpenRouter();
  const response = await openai.chat.completions.create({
    model: "google/gemini-2.0-flash-001",
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Source chunks:\n${context}\n\nQuestion: ${question}` },
    ],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error("LLM returned empty response");

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("LLM returned invalid JSON");
  }
  if (!parsed || typeof parsed !== "object") throw new Error("LLM returned an invalid answer object");

  const value = parsed as Record<string, unknown>;
  const citations = Array.isArray(value.citations) ? value.citations.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const citation = item as Record<string, unknown>;
    if (typeof citation.chunkId !== "string" || typeof citation.quote !== "string") return [];
    return [{ chunkId: citation.chunkId, sourceId: "", quote: citation.quote }];
  }) : [];

  return {
    answer: typeof value.answer === "string" ? value.answer.trim() : "",
    citations,
    confidence: typeof value.confidence === "number" && Number.isFinite(value.confidence)
      ? Math.max(0, Math.min(1, value.confidence)) : 0,
    covered: value.covered === true,
  };
}
