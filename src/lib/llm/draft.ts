import { OpenAI } from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `You are a documentation writer. Given a customer question and the closest matching source chunks (which may be empty), write a proposed knowledge-base article that answers the question.

Rules:
- Base the draft on the provided chunks only. If chunks are empty, write a helpful draft but flag it for review.
- Return JSON only.
- Keep the draft concise and accurate.
- Include a title, body, and notes about any uncertainty.

Response format:
{
  "title": "string",
  "body": "string",
  "notes": "string"
}`;

export interface DraftResult {
  title: string;
  body: string;
  notes: string;
}

export interface SourceChunk {
  id: string;
  text: string;
}

export async function generateDraft(
  question: string,
  chunks: SourceChunk[]
): Promise<DraftResult> {
  const context = chunks
    .map((c) => `[${c.id}] ${c.text}`)
    .join("\n\n") || "(no matching chunks found)";

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Customer question: ${question}\n\nClosest source chunks:\n${context}`,
      },
    ],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("LLM returned empty response");
  }

  let parsed: DraftResult;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("LLM returned invalid JSON");
  }

  return {
    title: parsed.title || "",
    body: parsed.body || "",
    notes: parsed.notes || "",
  };
}
