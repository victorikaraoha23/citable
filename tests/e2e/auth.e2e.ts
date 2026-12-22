import { test, expect } from "@playwright/test";

test.describe("Authentication", () => {
  test("register via API sets token in localStorage, then dashboard loads", async ({ page }) => {
    const email = `e2e-${Date.now()}@example.com`;
    const password = "TestPass123!";

    // Register via API to get a real token
    const regRes = await page.request.post("/api/auth/register", {
      data: { email, password },
    });
    expect(regRes.ok()).toBe(true);
    const regBody = await regRes.json();
    expect(regBody.token).toBeTruthy();
    expect(regBody.workspaceId).toBeTruthy();

    // Set token and workspaceId in localStorage
    await page.goto("/");
    await page.evaluate(
      ([token, workspaceId]) => {
        localStorage.setItem("citable_token", token);
        localStorage.setItem("citable_workspace", workspaceId);
      },
      [regBody.token, regBody.workspaceId]
    );

    // Navigate to dashboard - should load without redirect
    await page.goto("/dashboard");
    await expect(page).toHaveURL("/dashboard");
    await expect(page.getByRole("heading", { name: /dashboard/i })).toBeVisible();
  });

  test("login via API sets token, then chat page loads", async ({ page }) => {
    const email = `e2e-${Date.now()}@example.com`;
    const password = "TestPass123!";

    // Register first
    await page.request.post("/api/auth/register", {
      data: { email, password },
    });

    // Login via API
    const loginRes = await page.request.post("/api/auth/login", {
      data: { email, password },
    });
    expect(loginRes.ok()).toBe(true);
    const loginBody = await loginRes.json();
    expect(loginBody.token).toBeTruthy();

    // Set in localStorage
    await page.goto("/");
    await page.evaluate(
      ([token, workspaceId]) => {
        localStorage.setItem("citable_token", token);
        localStorage.setItem("citable_workspace", workspaceId);
      },
      [loginBody.token, loginBody.workspaceId]
    );

    // Navigate to chat
    await page.goto("/dashboard/chat");
    await expect(page.getByRole("heading", { name: /chat with citable/i })).toBeVisible();
  });

  test("protected route shows auth prompt when not logged in", async ({ page }) => {
    await page.goto("/dashboard/chat");
    // Should show connect prompt or redirect
    await expect(
      page.getByText(/enter your token|connect|sign in/i).first()
    ).toBeVisible();
  });
});
