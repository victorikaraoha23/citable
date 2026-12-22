import { describe, it, expect, beforeEach, vi } from "vitest";
import { GET } from "@/app/api/gaps/route";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  gap: {},
  question: {},
  draft: {},
}));

const mockVerifyToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  verifyToken: mockVerifyToken,
}));

import { GET } from "@/app/api/gaps/route";

beforeEach(() => {
  mockDb.select.mockReset();
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("GET /api/gaps", () => {
  it("returns 401 when no token", async () => {
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("returns gaps when token and workspaceId provided", async () => {
    mockJson.mockResolvedValue({});
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockResolvedValue({
        id: "g_1",
        questionId: "q_1",
        workspaceId: "w_1",
        reason: "not_covered",
        status: "open",
        createdAt: new Date(),
        question: { id: "q_1", text: "How do I export?" },
        draft: null,
      }),
    });

    const req = mockRequest() as any;
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.gaps).toBeDefined();
    expect(Array.isArray(body.gaps)).toBe(true);
  });

  it("returns 400 when workspaceId missing", async () => {
    const req = mockRequest() as any;
    req.headers = new Headers({ authorization: "Bearer test-token" });
    const res = await GET(req);
    expect(res.status).toBe(400);
  });
});
