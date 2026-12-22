import { type Page } from "@playwright/test";

export const workspaceId = "11111111-1111-4111-8111-111111111111";
export const secondWorkspaceId = "22222222-2222-4222-8222-222222222222";

export async function selectWorkspace(page: Page, id = workspaceId, name = "Acme Support") {
  await page.addInitScript(({ workspaceId: id, workspaceName }) => {
    localStorage.setItem("citable_workspace", id);
    localStorage.setItem("citable_workspace_name", workspaceName);
  }, { workspaceId: id, workspaceName: name });
}

export async function mockWorkspaceList(page: Page, names = [{ id: workspaceId, name: "Acme Support" }]) {
  await page.route("**/api/workspaces", async route => {
    if (route.request().method() === "GET") return route.fulfill({ json: { workspaces: names } });
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON() as { name?: string };
      return route.fulfill({ status: 201, json: { workspace: { id: workspaceId, name: body.name || "New workspace" } } });
    }
    return route.fallback();
  });
}

export async function mockWorkspaceOverview(page: Page) {
  await page.route("**/api/sources?**", route => route.fulfill({ json: { sources: [] } }));
  await page.route("**/api/gaps?**", route => route.fulfill({ json: { gaps: [] } }));
  await page.route("**/api/widget/config?**", route => route.fulfill({ json: { widgetKey: null, allowedOrigins: [] } }));
}
