import { describe, it, expect, beforeEach, vi } from "vitest";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  gap: {},
  source: {},
  question: {},
  user: { email: "email" },
}));

const mockVerifyToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  verifyToken: mockVerifyToken,
}));

import { GET } from "@/app/api/brief/route";

beforeEach(() => {
  mockDb.select.mockReset();
  mockVerifyToken.mockReset();
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
  url: "http://localhost/api/brief?workspaceId=w_1",
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("GET /api/brief", () => {
  it("returns 401 when no token", async () => {
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("returns weekly brief with gaps, closures, and new docs", async () => {
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });

    let selectCallCount = 0;
    mockDb.select.mockImplementation(() => {
      selectCallCount++;
      if (selectCallCount === 1) {
        return {
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue([
              {
                id: "g_1",
                status: "open",
                reason: "not_covered",
                createdAt: new Date("2026-12-18T10:00:00Z"),
                questionText: "How do I export data?",
              },
              {
                id: "g_2",
                status: "closed",
                reason: "low_confidence",
                createdAt: new Date("2026-12-17T10:00:00Z"),
                questionText: "What is my plan limit?",
              },
            ]),
          }),
        };
      }
      return {
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue([
            { id: "s_1", workspaceId: "w_1", title: "Doc 1", kind: "md" },
            { id: "s_2", workspaceId: "w_1", title: "Doc 2", kind: "md" },
            { id: "s_3", workspaceId: "w_1", title: "Doc 3", kind: "url" },
          ]),
        }),
      };
    });

    const req = mockRequest() as any;
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.periodStart).toBeDefined();
    expect(body.periodEnd).toBeDefined();
    expect(body.gapsOpened).toBe(1);
    expect(body.gapsClosed).toBe(1);
    expect(body.topQuestions).toHaveLength(2);
    expect(body.topQuestions[0].question).toBe("How do I export data?");
    expect(body.topQuestions[0].count).toBe(1);
    expect(body.newDocs).toBe(3);
  });

  it("returns empty brief when no activity", async () => {
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });

    let selectCallCount = 0;
    mockDb.select.mockImplementation(() => {
      selectCallCount++;
      if (selectCallCount === 1) {
        return {
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue([]),
          }),
        };
      }
      return {
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue([]),
        }),
      };
    });

    const req = mockRequest() as any;
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.gapsOpened).toBe(0);
    expect(body.gapsClosed).toBe(0);
    expect(body.topQuestions).toHaveLength(0);
    expect(body.newDocs).toBe(0);
  });
});
