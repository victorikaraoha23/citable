import { describe, it, expect, beforeEach, vi } from "vitest";
import { POST } from "@/app/api/auth/register/route";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  user: {},
  workspace: {},
})));

const mockVerifyToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  verifyToken: mockVerifyToken,
}));

import { POST } from "@/app/api/auth/register/route";

beforeEach(() => {
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
  headers: new Headers({ authorization: "Bearer test-token" }),
}));

describe("POST /api/auth/register", () => {
  it("returns 400 when email or password missing", async () => {
    const req = mockRequest() as any;
    req.headers = new Headers({ authorization: "Bearer test-token" });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 409 when user already exists", async () => {
    mockJson.mockResolvedValue({ email: "test@test.com", password: "password123" });
    mockDb.select.mockResolvedValue([{ email: "test@test.com" }]);
    mockDb.insert.mockResolvedValue([{ id: "u_1" }]);
    const req = mockRequest() as any;
    req.headers = new Headers({ authorization: "Bearer test-token" });
    const res = await POST(req);
    expect(res.status).toBe(409);
  });

  it("returns user token when registration successful", async () => {
    mockJson.mockResolvedValue({ email: "new@test.com", password: "password123" });
    mockDb.select.mockResolvedValue([]);
    mockDb.insert.mockResolvedValue([{ id: "u_1", email: "new@test.com" }]);
    const req = mockRequest() as any;
    req.headers = new Headers({ authorization: "Bearer test-token" });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user).toBeDefined();
    expect(body.token).toBeDefined();
  });
});
