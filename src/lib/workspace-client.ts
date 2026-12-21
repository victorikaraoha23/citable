export type StoredWorkspace = { id: string; name: string };

export function getStoredWorkspace(): StoredWorkspace | null {
  if (typeof window === "undefined") return null;
  const id = window.localStorage.getItem("citable_workspace") || "";
  // Remove legacy bearer credentials. Workspace authorization now comes from
  // the encrypted, HttpOnly WorkOS session cookie.
  window.localStorage.removeItem("citable_workspace_key");
  if (!id) return null;
  return { id, name: window.localStorage.getItem("citable_workspace_name") || "Your workspace" };
}

export function workspaceHeaders(): Record<string, string> {
  return {};
}
