import { describe, it, expect, beforeEach, vi } from "vitest";
import { GET, POST } from "@/app/api/sources/route";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  user: {},
  workspace: {},
  source: {},
  chunk: {},
}));

const mockVerifyToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  verifyToken: mockVerifyToken,
}));

import { GET, POST } from "@/app/api/sources/route";

beforeEach(() => {
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("GET /api/sources", () => {
  it("returns 401 when no token", async () => {
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("returns sources when token and workspaceId provided", async () => {
    mockJson.mockResolvedValue({});
    mockVerifyToken.mockResolvedValue({ userId: "u_1", workspaceId: "w_1" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockResolvedValue({
        id: "s_1",
        workspaceId: "w_1",
        title: "Test Doc",
        kind: "md",
        rawText: "Test content",
        addedAt: new Date(),
        status: "ready",
      }),
    });

    const req = mockRequest() as any;
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.sources).toBeDefined();
    expect(Array.isArray(body.sources)).toBe(true);
  });
});

describe("POST /api/sources", () => {
  it("returns 401 when no token", async () => {
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns error when missing required fields", async () => {
    mockJson.mockResolvedValue({});
    const req = mockRequest() as any;
    req.headers = new Headers({ authorization: "Bearer test-token" });
    req.headers = new Headers({ authorization: "Bearer test-token" });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
