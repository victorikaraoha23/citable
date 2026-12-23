import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { mockWorkspaceList, mockWorkspaceOverview, selectWorkspace, workspaceId } from "./helpers";

const authState = process.env.PLAYWRIGHT_AUTH_STATE;
const hasAuthState = Boolean(authState && existsSync(resolve(authState)));

test.describe("Authenticated dashboard", () => {
  test.skip(!hasAuthState, "Set PLAYWRIGHT_AUTH_STATE to a WorkOS-authenticated storage state to run account tests.");

  test.beforeEach(async ({ page }) => {
    await selectWorkspace(page);
    await mockWorkspaceList(page);
    await mockWorkspaceOverview(page);
  });

  test("signed-in session survives a full page reload", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your knowledge,");
    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your knowledge,");
  });

  test("sign-out controls submit POST instead of navigating to a GET endpoint", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.locator('aside form[action="/sign-out"][method="post"] button[type="submit"]')).toHaveText("Sign out");
    const mobileSignOut = page.locator('nav[aria-label="Mobile workspace navigation"] form[action="/sign-out"][method="post"] button[type="submit"]');
    await expect(mobileSignOut).toHaveText("Sign out");
    await expect(page.locator('a[href="/sign-out"]')).toHaveCount(0);
  });

  test("dashboard loads the signed-in workspace overview", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your knowledge,");
    await expect(page.getByText("Acme Support").first()).toBeVisible();
    await expect(page.getByText("Documents in your library")).toBeVisible();
  });

  test("all dashboard sections are reachable from desktop navigation", async ({ page }) => {
    await page.goto("/dashboard");
    for (const [name, href] of [["Overview", "/dashboard"], ["Ask Citable", "/dashboard/chat"], ["Source library", "/dashboard/sources"], ["Knowledge gaps", "/dashboard/gaps"], ["Weekly brief", "/dashboard/brief"], ["Chat experience", "/dashboard/widget"]]) {
      await expect(page.locator(`aside a[href="${href}"]`, { hasText: name })).toBeVisible();
    }
    await expect(page.locator('aside form[action="/sign-out"][method="post"] button[type="submit"]')).toBeVisible();
  });

  test("mobile navigation exposes all workspace destinations and sign-out", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dashboard");
    const nav = page.getByRole("navigation", { name: "Mobile workspace navigation" });
    for (const name of ["Home", "Ask", "Sources", "Gaps", "Brief", "Website"]) await expect(nav.getByRole("link", { name })).toBeVisible();
    await expect(nav.getByRole("button", { name: "Sign out" })).toBeVisible();
  });


  test("separate WorkOS accounts retain separate browser identities", async ({ browser }) => {
    const secondState = process.env.PLAYWRIGHT_AUTH_STATE_SECOND;
    test.skip(!secondState || !existsSync(resolve(secondState)), "Set PLAYWRIGHT_AUTH_STATE_SECOND to a second WorkOS staging account state to run the account-separation check.");
    const firstContext = await browser.newContext({ storageState: resolve(authState!) });
    const secondContext = await browser.newContext({ storageState: resolve(secondState!) });
    try {
      for (const context of [firstContext, secondContext]) {
        await context.route("**/api/workspaces", route => route.fulfill({ json: { workspaces: [] } }));
      }
      const firstPage = await firstContext.newPage();
      const secondPage = await secondContext.newPage();
      await Promise.all([firstPage.goto("/dashboard"), secondPage.goto("/dashboard")]);
      const firstEmail = firstPage.locator("aside").getByText(/@/).last();
      const secondEmail = secondPage.locator("aside").getByText(/@/).last();
      await expect(firstEmail).toContainText(/@/);
      await expect(secondEmail).toContainText(/@/);
      expect((await firstEmail.textContent())?.trim()).not.toBe((await secondEmail.textContent())?.trim());
    } finally {
      await firstContext.close();
      await secondContext.close();
    }
  });

  test("switching workspaces updates the active workspace id", async ({ page }) => {
    await mockWorkspaceList(page, [
      { id: workspaceId, name: "Acme Support" },
      { id: "22222222-2222-4222-8222-222222222222", name: "Northwind Help" },
    ]);
    await page.goto("/dashboard");
    await page.getByLabel("Switch workspace").selectOption("22222222-2222-4222-8222-222222222222");
    await expect.poll(() => page.evaluate(() => localStorage.getItem("citable_workspace"))).toBe("22222222-2222-4222-8222-222222222222");
    await expect(page.getByText("Northwind Help").first()).toBeVisible();
  });

  test("workspace creation button is a form submit control", async ({ page }) => {
    await page.addInitScript(() => { localStorage.removeItem("citable_workspace"); localStorage.removeItem("citable_workspace_name"); });
    await page.route("**/api/workspaces", route => route.request().method() === "GET"
      ? route.fulfill({ json: { workspaces: [] } })
      : route.fallback());
    await page.goto("/dashboard");
    const createButton = page.getByRole("button", { name: /create workspace/i });
    await expect(createButton).toHaveAttribute("type", "submit");
  });

  test("workspace list failures are visible and retryable", async ({ page }) => {
    await page.addInitScript(() => { localStorage.removeItem("citable_workspace"); localStorage.removeItem("citable_workspace_name"); });
    let attempts = 0;
    await page.route("**/api/workspaces", route => {
      attempts += 1;
      return attempts === 1
        ? route.fulfill({ status: 500, json: { error: { message: "Could not load your workspaces." } } })
        : route.fulfill({ json: { workspaces: [] } });
    });
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "We couldn’t load your account" })).toBeVisible();
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("heading", { name: "Start with a workspace." })).toBeVisible();
  });

  test("workspace creation failures show a useful message and preserve the entered name", async ({ page }) => {
    await page.addInitScript(() => { localStorage.removeItem("citable_workspace"); localStorage.removeItem("citable_workspace_name"); });
    await page.route("**/api/workspaces", route => route.request().method() === "GET"
      ? route.fulfill({ json: { workspaces: [] } })
      : route.fulfill({ status: 500, json: { error: { code: "INTERNAL_ERROR", message: "Could not create your workspace. Please try again." } } }));
    await page.goto("/dashboard");
    const name = page.getByRole("textbox", { name: "Workspace name" });
    await name.fill("Failed Workspace");
    await page.getByRole("button", { name: /create workspace/i }).click();
    await expect(page.getByRole("alert")).toContainText("Could not create your workspace");
    await expect(name).toHaveValue("Failed Workspace");
  });

  test("workspace creation handles success and persists the selected workspace", async ({ page }) => {
    await page.addInitScript(() => { localStorage.removeItem("citable_workspace"); localStorage.removeItem("citable_workspace_name"); });
    await page.route("**/api/workspaces", async route => {
      if (route.request().method() === "GET") return route.fulfill({ json: { workspaces: [] } });
      const body = route.request().postDataJSON() as { name: string };
      return route.fulfill({ status: 201, json: { workspace: { id: "33333333-3333-4333-8333-333333333333", name: body.name } } });
    });
    await mockWorkspaceOverview(page);
    await page.goto("/dashboard");
    await page.getByRole("textbox", { name: "Workspace name" }).fill("New Support Team");
    await page.getByRole("button", { name: /create workspace/i }).click();
    await expect(page.getByText("New Support Team").first()).toBeVisible();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("citable_workspace"))).toBe("33333333-3333-4333-8333-333333333333");
  });
});
