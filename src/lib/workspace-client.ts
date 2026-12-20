export function workspaceHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const key = window.localStorage.getItem("citable_workspace_key") || "";
  return key ? { "x-workspace-key": key } : {};
}
