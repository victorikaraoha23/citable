import { describe, it, expect, beforeEach, vi } from "vitest";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  gap: {},
  draft: {},
  user: { email: "email" },
}));

const mockVerifyToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  verifyToken: mockVerifyToken,
}));

const mockGenerateDraft = vi.hoisted(() => vi.fn());
vi.mock("@/lib/llm/draft", () => ({
  generateDraft: mockGenerateDraft,
}));

import { POST } from "@/app/api/gaps/[gapId]/draft/route";

beforeEach(() => {
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
  mockDb.update.mockReset();
  mockVerifyToken.mockReset();
  mockGenerateDraft.mockReset();
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("POST /api/gaps/[gapId]/draft", () => {
  it("returns 401 when no token", async () => {
    mockJson.mockResolvedValue({});
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await POST(req, { params: { gapId: "g_1" } });
    expect(res.status).toBe(401);
  });

  it("returns 404 when gap not found", async () => {
    mockJson.mockResolvedValue({});
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });
    const req = mockRequest() as any;
    const res = await POST(req, { params: { gapId: "g_1" } });
    expect(res.status).toBe(404);
  });

  it("generates draft and returns it", async () => {
    mockJson.mockResolvedValue({});
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([
          { id: "g_1", questionId: "q_1", status: "open", reason: "not_covered" },
        ]),
      }),
    });
    mockGenerateDraft.mockResolvedValue({
      title: "How to export data",
      body: "You can export data as CSV.",
      notes: "Drafted from matching docs.",
    });
    const mockReturning = vi.fn().mockResolvedValue([
      { id: "d_1", gapId: "g_1", text: "You can export data as CSV.", approvedAt: null },
    ]);
    mockDb.insert.mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: mockReturning,
      }),
    });
    const mockUpdateReturning = vi.fn().mockResolvedValue([{ id: "g_1", status: "drafted" }]);
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: mockUpdateReturning,
        }),
      }),
    });

    const req = mockRequest() as any;
    const res = await POST(req, { params: { gapId: "g_1" } });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.draft.title).toBe("How to export data");
    expect(body.draft.body).toBe("You can export data as CSV.");
    expect(body.gap.status).toBe("drafted");
  });
});
