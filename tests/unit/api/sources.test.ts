import { describe, it, expect, beforeEach, vi } from "vitest";

const mockDb = vi.hoisted(() => ({
  insert: vi.fn(),
  select: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  source: {},
  chunk: {},
  user: { email: "email" },
}));

const mockVerifyToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  verifyToken: mockVerifyToken,
}));

const mockExtractSourceText = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ingest/parse-source", () => ({
  extractSourceText: mockExtractSourceText,
}));

const mockEmbedText = vi.hoisted(() => vi.fn());
vi.mock("@/lib/embedding/embed", () => ({
  embedText: mockEmbedText,
}));

const mockChunkText = vi.hoisted(() => vi.fn());
vi.mock("@/lib/chunk-text", () => ({
  chunkText: mockChunkText,
}));

let insertCallCount = 0;

import { POST } from "@/app/api/sources/route";

beforeEach(() => {
  mockDb.insert.mockReset();
  mockDb.update.mockReset();
  mockVerifyToken.mockReset();
  mockExtractSourceText.mockReset();
  mockEmbedText.mockReset();
  mockChunkText.mockReset();
  insertCallCount = 0;
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("POST /api/sources", () => {
  it("returns 401 when no token", async () => {
    mockJson.mockResolvedValue({});
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 400 when required fields missing", async () => {
    mockJson.mockResolvedValue({ title: "Test" });
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("creates source, chunks, embeds, and stores chunks", async () => {
    mockJson.mockResolvedValue({
      workspaceId: "w_1",
      title: "My Handbook",
      kind: "md",
      content: "# Hello\n\nSome content here.",
    });
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockExtractSourceText.mockResolvedValue("# Hello\n\nSome content here.");
    mockChunkText.mockReturnValue([
      { ordinal: 0, text: "# Hello\n\nSome content here." },
    ]);
    mockEmbedText.mockResolvedValue([0.1, 0.2, 0.3]);

    const mockSourceReturning = vi.fn().mockResolvedValue([
      { id: "s_1", title: "My Handbook", workspaceId: "w_1" },
    ]);
    const mockChunkReturning = vi.fn().mockResolvedValue([
      { id: "c_1", sourceId: "s_1", ordinal: 0, text: "# Hello\n\nSome content here." },
    ]);
    let insertCallCount = 0;
    mockDb.insert.mockImplementation(() => {
      insertCallCount++;
      if (insertCallCount === 1) {
        return {
          values: vi.fn().mockReturnValue({
            returning: mockSourceReturning,
          }),
        };
      }
      return {
        values: vi.fn().mockReturnValue({
          returning: mockChunkReturning,
        }),
      };
    });
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });

    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.source.id).toBe("s_1");
    expect(body.chunks).toHaveLength(1);
    expect(body.chunks[0].embedding).toEqual([0.1, 0.2, 0.3]);
  });
});
