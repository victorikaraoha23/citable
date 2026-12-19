import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { validateBootEnv } from "@/lib/db";

const originalDbUrl = process.env.DATABASE_URL;

afterEach(() => {
  process.env.DATABASE_URL = originalDbUrl;
  vi.restoreAllMocks();
});

describe("validateBootEnv", () => {
  it("passes when DATABASE_URL is set", () => {
    expect(() => validateBootEnv()).not.toThrow();
  });

  it("throws when DATABASE_URL is missing", () => {
    delete process.env.DATABASE_URL;
    expect(() => validateBootEnv()).toThrow("DATABASE_URL is not set");
  });
});
