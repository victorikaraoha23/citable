import { describe, it, expect, beforeEach, vi } from "vitest";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
  user: { email: "email" },
}));

const mockVerifyPassword = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/password", () => ({
  verifyPassword: mockVerifyPassword,
}));

const mockSignToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  signToken: mockSignToken,
}));

import { POST } from "@/app/api/auth/login/route";

beforeEach(() => {
  mockDb.select.mockReset();
  mockVerifyPassword.mockReset();
  mockSignToken.mockReset();
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
}));

describe("POST /api/auth/login", () => {
  it("returns 400 when email or password missing", async () => {
    mockJson.mockResolvedValue({ email: "", password: "" });
    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 401 when user not found", async () => {
    mockJson.mockResolvedValue({ email: "a@b.com", password: "secret123" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });
    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("returns 401 when password is wrong", async () => {
    mockJson.mockResolvedValue({ email: "a@b.com", password: "wrong" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([{ id: "u_1", email: "a@b.com", passwordHash: "hash", workspaceId: "w_1" }]),
      }),
    });
    mockVerifyPassword.mockResolvedValue(false);
    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns token on success", async () => {
    mockJson.mockResolvedValue({ email: "a@b.com", password: "secret123" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([{ id: "u_1", email: "a@b.com", passwordHash: "hash", workspaceId: "w_1" }]),
      }),
    });
    mockVerifyPassword.mockResolvedValue(true);
    mockSignToken.mockResolvedValue("jwt-token");

    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.token).toBe("jwt-token");
    expect(body.user.email).toBe("a@b.com");
  });
});
