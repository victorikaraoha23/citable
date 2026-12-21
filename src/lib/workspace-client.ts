export type StoredWorkspace = { id: string; name: string };

export function getStoredWorkspace(): StoredWorkspace | null {
  if (typeof window === "undefined") return null;
  const id = window.localStorage.getItem("citable_workspace") || "";
  const key = window.localStorage.getItem("citable_workspace_key") || "";
  if (!id || !key) {
    window.localStorage.removeItem("citable_workspace");
    window.localStorage.removeItem("citable_workspace_key");
    window.localStorage.removeItem("citable_workspace_name");
    return null;
  }
  return { id, name: window.localStorage.getItem("citable_workspace_name") || "Your workspace" };
}

export function workspaceHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const key = window.localStorage.getItem("citable_workspace_key") || "";
  return key ? { "x-workspace-key": key } : {};
}
