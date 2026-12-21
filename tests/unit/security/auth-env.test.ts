import { afterEach, describe, expect, it } from "vitest";
import { validateAuthEnv } from "@/lib/security/auth-env";

const names = ["WORKOS_CLIENT_ID", "WORKOS_COOKIE_PASSWORD", "NEXT_PUBLIC_WORKOS_REDIRECT_URI"] as const;
const original = Object.fromEntries(names.map(name => [name, process.env[name]]));

afterEach(() => {
  for (const name of names) {
    if (original[name] === undefined) delete process.env[name];
    else process.env[name] = original[name];
  }
});

describe("WorkOS environment validation", () => {
  it("accepts a complete AuthKit configuration", () => {
    process.env.WORKOS_CLIENT_ID = "client_test";
    process.env.WORKOS_COOKIE_PASSWORD = "x".repeat(32);
    process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI = "http://localhost:3000/callback";
    expect(() => validateAuthEnv()).not.toThrow();
  });

  it("rejects missing client configuration", () => {
    delete process.env.WORKOS_CLIENT_ID;
    expect(() => validateAuthEnv()).toThrow("WORKOS_CLIENT_ID is not set");
  });

  it("rejects weak cookie encryption secrets", () => {
    process.env.WORKOS_CLIENT_ID = "client_test";
    process.env.WORKOS_COOKIE_PASSWORD = "too-short";
    process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI = "http://localhost:3000/callback";
    expect(() => validateAuthEnv()).toThrow("at least 32 characters");
  });

  it("rejects malformed callback URLs", () => {
    process.env.WORKOS_CLIENT_ID = "client_test";
    process.env.WORKOS_COOKIE_PASSWORD = "x".repeat(32);
    process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI = "/callback";
    expect(() => validateAuthEnv()).toThrow("absolute URL");
  });
});
