import { describe, it, expect, beforeEach, vi } from "vitest";
import { POST } from "@/app/api/brief/route";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  gap: {},
  source: {},
  question: {},
  draft: {},
  brief: {},
}));

const mockVerifyToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  verifyToken: mockVerifyToken,
}));

import { POST } from "@/app/api/brief/route";

beforeEach(() => {
  mockDb.select.mockReset();
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("GET /api/brief", () => {
  it("returns 401 when no token", async () => {
    mockJson.mockResolvedValue({});
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns brief when token and workspaceId provided", async () => {
    mockJson.mockResolvedValue({});
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockResolvedValue({
        periodStart: "2024-01-01",
        periodEnd: "2024-01-07",
        gapsOpened: 5,
        gapsClosed: 3,
        newDocs: 2,
        topQuestions: [{ question: "How do I export?", count: 10 }],
      }),
    });

    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.gapsOpened).toBe(5);
    expect(body.gapsClosed).toBe(3);
    expect(body.newDocs).toBe(2);
  });

  it("returns 400 when workspaceId missing", async () => {
    mockJson.mockResolvedValue({});
    mockVerifyToken.mockResolvedValue({ userId: "u_1" }); // no workspaceId
    const req = mockRequest() as any;
    req.headers = new Headers({ authorization: "Bearer test-token" });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
