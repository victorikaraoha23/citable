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
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your website chat");
    await expect(page.getByRole("button", { name: /enable website chat/i })).toBeDisabled();
  });

  test("validates one website and its www alias before saving the allowlist", async ({ page }) => {
    let key = "widget-key-initial";
    let savedOrigins: string[] = [];
    await page.route("**/api/widget/config?**", route => route.fulfill({ json: { widgetKey: null, allowedOrigins: [] } }));
    await page.route("**/api/widget/config", async route => {
      if (route.request().method() === "GET") return route.fulfill({ json: { widgetKey: key, allowedOrigins: savedOrigins } });
      const body = route.request().postDataJSON() as { allowedOrigins: string[]; rotate?: boolean };
      savedOrigins = body.allowedOrigins;
      if (body.rotate) key = "widget-key-rotated";
      return route.fulfill({ json: { widgetKey: key, allowedOrigins: savedOrigins } });
    });
    await page.goto("/dashboard/widget");
    const input = page.getByRole("textbox", { name: "Website address" });
    await input.fill("https://example.com/help");
    await page.getByRole("button", { name: "Add website" }).click();
    await expect(page.getByRole("alert")).toContainText("Do not include a page path");
    await input.fill("https://example.com");
    await page.getByRole("button", { name: "Add website" }).click();
    await expect(page.getByText("https://example.com", { exact: true })).toBeVisible();
    await input.fill("https://www.example.com");
    await page.getByRole("button", { name: "Add website" }).click();
    await expect(page.getByText("2 / 2 addresses")).toBeVisible();
    await page.getByRole("button", { name: /enable website chat/i }).click();
    await expect(page.getByText(/data-key="widget-key-initial"/)).toBeVisible();
    expect(savedOrigins).toEqual(["https://example.com", "https://www.example.com"]);
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: /rotate widget key/i }).click();
    await expect(page.getByText(/data-key="widget-key-rotated"/)).toBeVisible();
    await expect(page.getByRole("status")).toContainText("Widget key rotated");
  });

  test("prevents connecting an unrelated website to the same knowledge base", async ({ page }) => {
    await page.route("**/api/widget/config?**", route => route.fulfill({ json: { widgetKey: "widget-key-existing-123456789012", allowedOrigins: ["https://example.com"] } }));
    await page.goto("/dashboard/widget");
    const input = page.getByRole("textbox", { name: "Website address" });
    await input.fill("https://another-company.com");
    await page.getByRole("button", { name: "Add website" }).click();
    await expect(page.getByRole("alert")).toContainText("one website");
    await expect(page.getByText("1 / 2 addresses")).toBeVisible();
    await input.fill("https://www.example.com");
    await page.getByRole("button", { name: "Add website" }).click();
    await expect(page.getByText("2 / 2 addresses")).toBeVisible();
    await expect(page.getByText("https://www.example.com", { exact: true })).toBeVisible();
  });

  test("lets workspace owners choose launcher styles and customize widget appearance", async ({ page }) => {
    const appearance = { primaryColor: "#235a3b", panelColor: "#f5f7f4", textColor: "#18231c", headerTitle: "Prison Bites support", welcomeMessage: "How can we help?", launcherLabel: "Ask Prison Bites", headerImageUrl: "https://example.com/logo.png", launcherStyle: "robot", launcherImageUrl: "" };
    await page.route("**/api/widget/config?**", route => route.fulfill({ json: { widgetKey: "widget-key-existing-123456789012", allowedOrigins: ["https://example.com"], appearance } }));
    await page.goto("/dashboard/widget");
    await expect(page.getByRole("heading", { name: "Design your chat widget" })).toBeVisible();
    await expect(page.getByLabel("Chat title")).toHaveValue("Prison Bites support");
    await page.getByRole("button", { name: /Text button/ }).click();
    await page.getByLabel("Chat title").fill("Customer care");
    await expect(page.getByText("Customer care").last()).toBeVisible();
    let saved = false;
    await page.route("**/api/widget/config", async route => {
      if (route.request().method() === "POST") {
        const body = route.request().postDataJSON() as { appearance: { headerTitle: string; launcherStyle: string } };
        saved = body.appearance.headerTitle === "Customer care" && body.appearance.launcherStyle === "text";
        return route.fulfill({ json: { widgetKey: "widget-key-existing-123456789012", allowedOrigins: ["https://example.com"], appearance: body.appearance } });
      }
      return route.continue();
    });
    await page.getByRole("button", { name: "Save widget design" }).click();
    await expect.poll(() => saved).toBe(true);
    await expect(page.getByRole("status")).toContainText("Widget settings saved");
  });

  test("keeps the dashboard within narrow and zoom-like viewport widths", async ({ page }) => {
    await page.route("**/api/widget/config?**", route => route.fulfill({ json: { widgetKey: "widget-key-existing-123456789012", allowedOrigins: ["https://example.com"] } }));
    await page.goto("/dashboard/widget");
    for (const width of [320, 360, 390, 768]) {
      await page.setViewportSize({ width, height: 820 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
    }
  });
});
