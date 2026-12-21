import { afterEach, describe, expect, it, vi } from "vitest";
import { getStoredWorkspace, workspaceHeaders } from "@/lib/workspace-client";

function mockStorage(values: Record<string, string>) {
  const store = new Map(Object.entries(values));
  const localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  };
  vi.stubGlobal("window", { localStorage });
  return store;
}

afterEach(() => vi.unstubAllGlobals());

describe("workspace browser storage", () => {
  it("returns an account-owned workspace and removes the legacy browser key", () => {
    const store = mockStorage({ citable_workspace: "workspace-1", citable_workspace_key: "legacy-secret", citable_workspace_name: "Acme" });
    expect(getStoredWorkspace()).toEqual({ id: "workspace-1", name: "Acme" });
    expect(store.has("citable_workspace_key")).toBe(false);
    expect(workspaceHeaders()).toEqual({});
  });

  it("keeps the selected workspace when no legacy key exists", () => {
    mockStorage({ citable_workspace: "workspace-1", citable_workspace_name: "Acme" });
    expect(getStoredWorkspace()).toEqual({ id: "workspace-1", name: "Acme" });
    expect(workspaceHeaders()).toEqual({});
  });

  it("clears a legacy key even when no workspace is selected", () => {
    const store = mockStorage({ citable_workspace_key: "legacy-secret" });
    expect(getStoredWorkspace()).toBeNull();
    expect(store.has("citable_workspace_key")).toBe(false);
  });

  it("uses a safe fallback name for older browser sessions", () => {
    mockStorage({ citable_workspace: "workspace-1" });
    expect(getStoredWorkspace()).toEqual({ id: "workspace-1", name: "Your workspace" });
  });
});
