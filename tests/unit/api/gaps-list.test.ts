import { describe, it, expect, beforeEach, vi } from "vitest";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  gap: {},
  draft: {},
  question: {},
  user: { email: "email" },
}));

const mockVerifyToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  verifyToken: mockVerifyToken,
}));

import { GET } from "@/app/api/gaps/route";

beforeEach(() => {
  mockDb.select.mockReset();
  mockVerifyToken.mockReset();
});

const mockRequest = vi.fn(() => ({
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("GET /api/gaps", () => {
  it("returns 401 when no token", async () => {
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("returns open gaps with draft info", async () => {
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          leftJoin: vi.fn().mockReturnValue({
            leftJoin: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockResolvedValue([
                {
                  id: "g_1",
                  questionId: "q_1",
                  workspaceId: "w_1",
                  reason: "not_covered",
                  status: "open",
                  createdAt: new Date("2026-12-18T00:00:00Z"),
                  question: { id: "q_1", text: "How do I export?", askedAt: new Date("2026-12-18T00:00:00Z") },
                  draft: { id: "d_1", text: "Draft answer", approvedAt: null },
                },
              ]),
            }),
          }),
        }),
      }),
    });

    const req = mockRequest() as any;
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.gaps).toHaveLength(1);
    expect(body.gaps[0].id).toBe("g_1");
    expect(body.gaps[0].reason).toBe("not_covered");
    expect(body.gaps[0].status).toBe("open");
    expect(body.gaps[0].question.text).toBe("How do I export?");
    expect(body.gaps[0].draft.text).toBe("Draft answer");
  });

  it("returns empty array when no gaps", async () => {
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          leftJoin: vi.fn().mockReturnValue({
            leftJoin: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockResolvedValue([]),
            }),
          }),
        }),
      }),
    });

    const req = mockRequest() as any;
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.gaps).toHaveLength(0);
  });
});
