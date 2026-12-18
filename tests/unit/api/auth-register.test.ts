import { describe, it, expect, beforeEach, vi } from "vitest";

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(() => mockDb),
}));

const mockHashPassword = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/password", () => ({
  hashPassword: mockHashPassword,
}));

const mockSignToken = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/token", () => ({
  signToken: mockSignToken,
}));

import { POST } from "@/app/api/auth/register/route";

beforeEach(() => {
  mockDb.select.mockReset();
  mockDb.insert.mockReset();
  mockHashPassword.mockReset();
  mockSignToken.mockReset();
});

const mockJson = vi.fn();
const mockRequest = vi.fn(() => ({
  json: mockJson,
}));

describe("POST /api/auth/register", () => {
  it("returns 400 when email or password missing", async () => {
    mockJson.mockResolvedValue({ email: "", password: "" });
    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 409 when user already exists", async () => {
    mockJson.mockResolvedValue({ email: "a@b.com", password: "secret123" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([{ id: "existing" }]),
      }),
    });
    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(409);
  });

  it("creates user and returns token on success", async () => {
    mockJson.mockResolvedValue({ email: "a@b.com", password: "secret123" });
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });
    mockHashPassword.mockResolvedValue("hashed-password");
    let insertCallCount = 0;
    mockDb.insert.mockImplementation(() => {
      insertCallCount++;
      if (insertCallCount === 1) {
        return {
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([{ id: "w_1", name: "test" }]),
          }),
        };
      }
      return {
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([
            { id: "u_1", email: "a@b.com", workspaceId: "w_1" },
          ]),
        }),
      };
    });
    mockSignToken.mockResolvedValue("jwt-token");

    const req = mockRequest() as any;
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.token).toBe("jwt-token");
    expect(body.user.email).toBe("a@b.com");
  });
});
