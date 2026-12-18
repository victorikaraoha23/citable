import { describe, it, expect, beforeEach, vi } from "vitest";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  user: { email: "email" },
  source: {},
  chunk: {},
  question: {},
  answer: {},
  gap: {},
}));

const mockVerifyToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  verifyToken: mockVerifyToken,
}));

const mockEmbedText = vi.hoisted(() => vi.fn());
vi.mock("@/lib/embedding/embed", () => ({
  embedText: mockEmbedText,
}));

const mockGenerateAnswer = vi.hoisted(() => vi.fn());
vi.mock("@/lib/llm/answer", () => ({
  generateAnswer: mockGenerateAnswer,
}));

const mockShouldCreateGap = vi.hoisted(() => vi.fn());
vi.mock("@/lib/gaps/detect-gap", () => ({
  shouldCreateGap: mockShouldCreateGap,
}));

const mockCosineSimilarity = vi.hoisted(() => vi.fn());
vi.mock("@/lib/retrieval/similarity", () => ({
  cosineSimilarity: mockCosineSimilarity,
}));

import { POST } from "@/app/api/ask/route";

beforeEach(() => {
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
  mockVerifyToken.mockReset();
  mockEmbedText.mockReset();
  mockGenerateAnswer.mockReset();
  mockShouldCreateGap.mockReset();
  mockCosineSimilarity.mockReset();
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("POST /api/ask", () => {
  it("returns 401 when no token", async () => {
    mockJson.mockResolvedValue({ question: "How do I export?" });
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns answer with citations when confident", async () => {
    mockJson.mockResolvedValue({ question: "How do I export?" });
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockEmbedText.mockResolvedValue([0.1, 0.2, 0.3]);
    mockCosineSimilarity.mockReturnValue(0.95);
    mockDb.select.mockReturnValue({
      from: vi.fn().mockResolvedValue([
        { id: "c_1", text: "Export generates CSV", embedding: "[0.1,0.2,0.3]", sourceId: "s_1" },
      ]),
    });
    mockGenerateAnswer.mockResolvedValue({
      answer: "You can export as CSV.",
      citations: [{ chunkId: "c_1", sourceId: "s_1", quote: "Export generates CSV" }],
      confidence: 0.95,
      covered: true,
    });
    mockShouldCreateGap.mockReturnValue({ isGap: false, reason: "" });
    mockDb.insert.mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{ id: "q_1" }]),
      }),
    });

    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.answer).toBe("You can export as CSV.");
    expect(body.confidence).toBe(0.95);
    expect(body.gap).toBeNull();
  });

  it("creates gap when confidence is low", async () => {
    mockJson.mockResolvedValue({ question: "Unknown question?" });
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockEmbedText.mockResolvedValue([0.1, 0.2, 0.3]);
    mockCosineSimilarity.mockReturnValue(0.1);
    mockDb.select.mockReturnValue({
      from: vi.fn().mockResolvedValue([]),
    });
    mockGenerateAnswer.mockResolvedValue({
      answer: "",
      citations: [],
      confidence: 0.2,
      covered: false,
    });
    mockShouldCreateGap.mockReturnValue({ isGap: true, reason: "not_covered" });
    let insertCallCount = 0;
    mockDb.insert.mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockImplementation(() => {
          insertCallCount++;
          if (insertCallCount === 1) return Promise.resolve([{ id: "q_1" }]);
          if (insertCallCount === 2) return Promise.resolve([{ id: "a_1" }]);
          return Promise.resolve([{ id: "g_1", reason: "not_covered", status: "open" }]);
        }),
      }),
    });

    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.gap).toBeDefined();
    expect(body.gap.reason).toBe("not_covered");
  });
});
