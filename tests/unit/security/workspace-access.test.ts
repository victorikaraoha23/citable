import { describe, expect, it } from "vitest";
import { hashWorkspaceKey, matchesWorkspaceKey } from "@/lib/security/workspace-access";

const validKey = "x".repeat(43);

describe("workspace access keys", () => {
  it("stores a one-way SHA-256 digest and validates the matching key", () => {
    const digest = hashWorkspaceKey(validKey);
    expect(digest).toMatch(/^[a-f0-9]{64}$/);
    expect(matchesWorkspaceKey(validKey, digest)).toBe(true);
    expect(digest).not.toBe(validKey);
  });

  it("rejects wrong, malformed, and missing keys", () => {
    const digest = hashWorkspaceKey(validKey);
    expect(matchesWorkspaceKey("wrong-key", digest)).toBe(false);
    expect(matchesWorkspaceKey("x".repeat(43), null)).toBe(false);
    expect(matchesWorkspaceKey("", digest)).toBe(false);
    expect(matchesWorkspaceKey("!".repeat(50), digest)).toBe(false);
  });
});
