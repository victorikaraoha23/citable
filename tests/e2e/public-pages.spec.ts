import { test, expect } from "@playwright/test";

test.describe("Public website", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("landing page communicates the product and exposes primary navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Support answers your team can");
    await expect(page.getByRole("link", { name: /get started/i }).first()).toHaveAttribute("href", "/sign-up");
    await expect(page.getByRole("navigation").getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "/pricing");
    await expect(page.getByRole("link", { name: /sign in/i })).toHaveAttribute("href", "/sign-in");
  });

  test("pricing page explains early access without implying paid billing is active", async ({ page }) => {
    await page.goto("/pricing");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Pay nothing today");
    await expect(page.getByText(/without a subscription/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /create your workspace/i })).toHaveAttribute("href", "/sign-up");
  });

  test("legacy chat URL redirects to dashboard chat, which is protected", async ({ request }) => {
    const legacy = await request.get("/chat", { maxRedirects: 0 });
    expect(legacy.status()).toBe(307);
    expect(legacy.headers().location).toBe("/dashboard/chat");
    const dashboard = await request.get("/dashboard/chat", { maxRedirects: 0 });
    expect(dashboard.status()).toBe(307);
    expect(dashboard.headers().location).toBe("/sign-in");
  });

  test("primary public pages resolve without a not-found response", async ({ page }) => {
    for (const path of ["/", "/pricing"]) {
      const response = await page.goto(path);
      expect(response?.status(), `${path} should resolve`).toBeLessThan(400);
      await expect(page.locator("body")).not.toContainText("404");
    }
  });
});
