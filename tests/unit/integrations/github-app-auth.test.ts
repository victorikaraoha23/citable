import { afterEach, describe, expect, it, vi } from "vitest";
import { createInstallState, verifyInstallState } from "@/lib/integrations/github/app-auth";

describe("GitHub App installation state", () => {
  afterEach(() => {
    vi.useRealTimers();
    delete process.env.GITHUB_APP_STATE_SECRET;
  });

  it("binds a signed state to the initiating workspace and cookie", () => {
    process.env.GITHUB_APP_STATE_SECRET = "test-only-secret-with-sufficient-entropy";
    const workspaceId = "f0f1f2f3-1111-4111-8111-111111111111";
    const { state, cookie } = createInstallState(workspaceId);
    expect(verifyInstallState(state, cookie)).toBe(workspaceId);
    expect(verifyInstallState(state, undefined)).toBeNull();
    expect(verifyInstallState(state, cookie + "tampered")).toBeNull();
  });

  it("rejects expired state", () => {
    process.env.GITHUB_APP_STATE_SECRET = "test-only-secret-with-sufficient-entropy";
    vi.useFakeTimers();
    const { state, cookie } = createInstallState("f0f1f2f3-1111-4111-8111-111111111111");
    vi.advanceTimersByTime(10 * 60 * 1000 + 1);
    expect(verifyInstallState(state, cookie)).toBeNull();
  });

  it("fails closed when the signing secret is absent", () => {
    expect(() => createInstallState("f0f1f2f3-1111-4111-8111-111111111111")).toThrow(/GITHUB_APP_STATE_SECRET/);
  });
});
