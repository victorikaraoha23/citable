import { describe, it, expect, beforeEach, vi } from "vitest";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  draft: {},
  gap: {},
  source: {},
  chunk: {},
  user: { email: "email" },
}));

const mockVerifyToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  verifyToken: mockVerifyToken,
}));

import { POST } from "@/app/api/drafts/approve/route";

beforeEach(() => {
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
  mockDb.update.mockReset();
  mockVerifyToken.mockReset();
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("POST /api/drafts/approve", () => {
  it("returns 401 when no token", async () => {
    mockJson.mockResolvedValue({ draftId: "d_1" });
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 404 when draft not found", async () => {
    mockJson.mockResolvedValue({ draftId: "d_1" });
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });
    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(404);
  });

  it("approves draft, creates source+chunk, closes gap", async () => {
    mockJson.mockResolvedValue({ draftId: "d_1" });
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });

    // First select: draft, second select: gap
    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([
            { id: "d_1", gapId: "g_1", text: "Approved answer body." },
          ]),
        }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([
            { id: "g_1", questionId: "q_1", status: "drafted", workspaceId: "w_1" },
          ]),
        }),
      });

    const insertResults = vi.fn()
      .mockResolvedValueOnce([{ id: "s_1", title: "Approved draft" }])
      .mockResolvedValueOnce([{ id: "c_1", text: "Approved answer body.", sourceId: "s_1", ordinal: 0 }]);

    mockDb.insert.mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: insertResults,
      }),
    });

    const mockGapUpdate = vi.fn().mockResolvedValue([
      { id: "g_1", status: "closed" },
    ]);
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: mockGapUpdate,
        }),
      }),
    });

    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.source.title).toBe("Approved draft");
    expect(body.chunk.text).toBe("Approved answer body.");
    expect(body.gap.status).toBe("closed");
  });
});
