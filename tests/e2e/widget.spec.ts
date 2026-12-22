import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { mockWorkspaceList, selectWorkspace } from "./helpers";

const authState = process.env.PLAYWRIGHT_AUTH_STATE;
const hasAuthState = Boolean(authState && existsSync(resolve(authState)));

test.describe("Website chat configuration", () => {
  test.skip(!hasAuthState, "Requires PLAYWRIGHT_AUTH_STATE from a WorkOS test account.");
  test.beforeEach(async ({ page }) => { await selectWorkspace(page); await mockWorkspaceList(page); });

  test("requires a website origin before enabling the widget", async ({ page }) => {
    await page.route("**/api/widget/config?**", route => route.fulfill({ json: { widgetKey: null, allowedOrigins: [] } }));
    await page.goto("/dashboard/widget");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Add Citable to your website");
    await expect(page.getByRole("button", { name: /enable website chat/i })).toBeDisabled();
  });

  test("saves allowed origins, displays embed code, and rotates the widget key", async ({ page }) => {
    let key = "widget-key-initial";
    const allowedOrigins = ["https://support.example.com"];
    await page.route("**/api/widget/config?**", route => route.fulfill({ json: { widgetKey: null, allowedOrigins: [] } }));
    await page.route("**/api/widget/config", async route => {
      if (route.request().method() === "GET") return route.fulfill({ json: { widgetKey: key, allowedOrigins } });
      const body = route.request().postDataJSON() as { allowedOrigins: string[]; rotate?: boolean };
      if (body.rotate) key = "widget-key-rotated";
      return route.fulfill({ json: { widgetKey: key, allowedOrigins: body.allowedOrigins } });
    });
    await page.goto("/dashboard/widget");
    await page.getByRole("textbox", { name: "Allowed website origins" }).fill("https://support.example.com");
    await page.getByRole("button", { name: /enable website chat/i }).click();
    await expect(page.getByText(/data-key="widget-key-initial"/)).toBeVisible();
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: /rotate widget key/i }).click();
    await expect(page.getByText(/data-key="widget-key-rotated"/)).toBeVisible();
    await expect(page.getByRole("status")).toContainText("Widget key rotated");
  });
});
