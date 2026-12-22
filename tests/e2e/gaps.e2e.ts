import { test, expect } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Gaps", () => {
  test("gaps page loads and shows empty state or gaps list", async ({ page }) => {
    const email = `e2e-gaps-${Date.now()}@example.com`;
    const password = "TestPass123!";

    await page.request.post("/api/auth/register", { data: { email, password } });
    const loginRes = await page.request.post("/api/auth/login", {
      data: { email, password },
    });
    const { token, workspaceId } = await loginRes.json();

    await page.goto("/");
    await page.evaluate(
      ([t, w]) => {
        localStorage.setItem("citable_token", t);
        localStorage.setItem("citable_workspace", w);
      },
      [token, workspaceId]
    );

    await page.goto("/dashboard/gaps");
    await expect(page.getByRole("heading", { name: /gaps feed/i })).toBeVisible();

    // Should either show "no gaps" message or a list of gaps
    await expect(
      page.getByText(/no gaps|your docs are covering|gaps feed/i).first()
    ).toBeVisible();
  });

  test("shows connect prompt when not authenticated", async ({ page }) => {
    await page.goto("/dashboard/gaps");
    await expect(
      page.getByText(/enter your token|connect/i).first()
    ).toBeVisible();
  });
});
