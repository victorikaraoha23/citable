import { describe, it, expect, beforeEach } from "vitest";
import { signToken, verifyToken } from "@/lib/auth/token";

beforeEach(() => {
  process.env.JWT_SECRET = "test-secret-key-do-not-use-in-production";
});

describe("signToken", () => {
  it("returns a JWT string with the given payload", async () => {
    const token = await signToken({ userId: "u_123", workspaceId: "w_456" });
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });

  it("throws when payload is missing userId", async () => {
    await expect(signToken({} as any)).rejects.toThrow();
  });
});

describe("verifyToken", () => {
  it("returns the payload for a valid token", async () => {
    const token = await signToken({ userId: "u_123", workspaceId: "w_456" });
    const payload = await verifyToken(token);
    expect(payload.userId).toBe("u_123");
    expect(payload.workspaceId).toBe("w_456");
  });

  it("throws when token is invalid", async () => {
    await expect(
      verifyToken("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1XzEyMyJ9.invalidsignature")
    ).rejects.toThrow();
  });
});
