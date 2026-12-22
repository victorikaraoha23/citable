import { describe, it, expect, beforeEach, vi } from "vitest";
import { POST } from "@/app/api/auth/login/route";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  user: {},
})));

const mockVerifyToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  verifyToken: mockVerifyToken,
}));

import { POST } from "@/app/api/auth/login/route";

beforeEach(() => {
  mockDb.select.mockReset();
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("POST /api/auth/login", () => {
  it("returns 401 when no credentials", async () => {
    const req = mockRequest() as any;
    req.headers = new Headers({});
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 401 when user not found", async () => {
    mockDb.select.mockResolvedValue([]);
    mockVerifyToken.mockReset();
    const req = mockRequest() as any;
    req.headers = new Headers({ authorization: "Bearer test-token" });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns user token when credentials valid", async () => {
    mockDb.select.mockResolvedValue([{ id: "u_1", email: "test@test.com", passwordHash: "hash", workspaceId: "w_1" }]);
    mockVerifyToken.mockReset();
    const req = mockRequest() as any;
    req.headers = new Headers({ authorization: "Bearer test-token" });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user).toBeDefined();
    expect(body.token).toBeDefined();
  });
});
