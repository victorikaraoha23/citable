import { describe, it, expect, beforeEach, vi } from "vitest";
import { POST } from "@/app/api/drafts/approve/route";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  gap: {},
  draft: {},
  source: {},
  chunk: {},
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
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("POST /api/drafts/approve", () => {
  it("returns 401 when no token", async () => {
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("approves draft and creates source chunk", async () => {
    mockJson.mockResolvedValue({ gapId: "g_1" });
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockResolvedValueOnce({
        id: "g_1",
        questionId: "q_1",
        workspaceId: "w_1",
      }),
    });
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockResolvedValueOnce({
        id: "g_1",
      }),
    });
    mockDb.insert.mockReturnValueOnce({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{ id: "s_1" }]),
      }),
    });
    mockDb.insert.mockReturnValueOnce({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{ id: "c_1" }]),
      }),
    });
    mockDb.update.mockReturnValueOnce({
      returning: vi.fn().mockResolvedValue([{ id: "g_1" }]),
    });

    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.gap).toBeDefined();
    expect(body.gap.status).toBe("closed");
  });

  it("returns 404 when draft not found", async () => {
    mockJson.mockResolvedValue({ gapId: "nonexistent" });
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockResolvedValueOnce({
        id: "nonexistent",
      }),
    });

    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(404);
  });
});
