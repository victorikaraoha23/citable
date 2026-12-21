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
  it("returns a connected workspace only when both id and key exist", () => {
    mockStorage({ citable_workspace: "workspace-1", citable_workspace_key: "secret", citable_workspace_name: "Acme" });
    expect(getStoredWorkspace()).toEqual({ id: "workspace-1", name: "Acme" });
    expect(workspaceHeaders()).toEqual({ "x-workspace-key": "secret" });
  });

  it("clears a stale workspace id when its access key is missing", () => {
    const store = mockStorage({ citable_workspace: "workspace-1", citable_workspace_name: "Acme" });
    expect(getStoredWorkspace()).toBeNull();
    expect(store.has("citable_workspace")).toBe(false);
    expect(store.has("citable_workspace_name")).toBe(false);
    expect(workspaceHeaders()).toEqual({});
  });

  it("clears a stale key when the workspace id is missing", () => {
    const store = mockStorage({ citable_workspace_key: "secret" });
    expect(getStoredWorkspace()).toBeNull();
    expect(store.has("citable_workspace_key")).toBe(false);
  });

  it("uses a safe fallback name for older browser sessions", () => {
    mockStorage({ citable_workspace: "workspace-1", citable_workspace_key: "secret" });
    expect(getStoredWorkspace()).toEqual({ id: "workspace-1", name: "Your workspace" });
  });
});
