import { OpenAI } from "openai";

const SYSTEM_PROMPT = `You are a helpful assistant that answers questions using ONLY the provided source chunks.

Rules:
- Answer only from the provided chunks. If the chunks don't cover the question, set covered: false and confidence < 0.4.
- Quote the exact supporting span for each citation.
- Never invent facts, URLs, or policies.
- Keep the answer short and direct.
- Return JSON only.

Response format:
{
  "answer": "string",
  "citations": [
    { "chunkId": "string", "sourceId": "string", "quote": "string" }
  ],
  "confidence": 0.0 to 1.0,
  "covered": boolean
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
}

function getOpenAI(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

export async function generateAnswer(
  question: string,
  chunks: SourceChunk[]
): Promise<AnswerResult> {
  const context = chunks
    .map((c) => `[${c.id}] ${c.text}`)
    .join("\n\n");

  const openai = getOpenAI();
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Source chunks:\n${context}\n\nQuestion: ${question}`,
      },
    ],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("LLM returned empty response");
  }

  let parsed: AnswerResult;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("LLM returned invalid JSON");
  }

  return {
    answer: parsed.answer || "",
    citations: parsed.citations || [],
    confidence: parsed.confidence ?? 0,
    covered: parsed.covered ?? false,
  };
}
