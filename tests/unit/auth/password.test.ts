import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

describe("hashPassword", () => {
  it("returns a non-empty hash for a non-empty password", async () => {
    const hash = await hashPassword("correct-horse-battery-staple");
    expect(typeof hash).toBe("string");
    expect(hash.length).toBeGreaterThan(0);
    expect(hash).not.toBe("correct-horse-battery-staple");
  });

  it("produces different hashes for the same password", async () => {
    const a = await hashPassword("same-password");
    const b = await hashPassword("same-password");
    expect(a).not.toBe(b);
  });

  it("throws when password is empty", async () => {
    await expect(hashPassword("")).rejects.toThrow();
  });
});

describe("verifyPassword", () => {
  it("returns true when password matches hash", async () => {
    const hash = await hashPassword("secret123");
    const ok = await verifyPassword("secret123", hash);
    expect(ok).toBe(true);
  });

  it("returns false when password does not match", async () => {
    const hash = await hashPassword("secret123");
    const ok = await verifyPassword("wrong-password", hash);
    expect(ok).toBe(false);
  });

  it("throws when hash is empty", async () => {
    await expect(verifyPassword("anything", "")).rejects.toThrow();
  });
});
