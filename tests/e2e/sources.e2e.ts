import { test, expect } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Sources", () => {
  test("add a source via UI and see it in the library", async ({ page }) => {
    const email = `e2e-src-${Date.now()}@example.com`;
    const password = "TestPass123!";

    // Register and login via API
    await page.request.post("/api/auth/register", { data: { email, password } });
    const loginRes = await page.request.post("/api/auth/login", {
      data: { email, password },
    });
    const { token, workspaceId } = await loginRes.json();

    // Set localStorage
    await page.goto("/");
    await page.evaluate(
      ([t, w]) => {
        localStorage.setItem("citable_token", t);
        localStorage.setItem("citable_workspace", w);
      },
      [token, workspaceId]
    );

    // Navigate to sources page
    await page.goto("/dashboard/sources");
    await expect(page.getByRole("heading", { name: /source library/i })).toBeVisible();

    // Fill the add source form
    await page.getByLabel(/kind/i).selectOption("md");
    await page.getByLabel(/title/i).fill("Test Source Document");
    await page.getByLabel(/content/i).fill(
      "# Test Document\n\nThis is a test document for E2E testing. It contains information about testing procedures and quality assurance."
    );

    // Submit
    await page.getByRole("button", { name: /add source/i }).click();

    // Should show success message
    await expect(page.getByText(/source.*added/i)).toBeVisible();

    // Verify source appears in list
    await expect(page.getByText("Test Source Document")).toBeVisible();
  });

  test("shows connect prompt when not authenticated", async ({ page }) => {
    await page.goto("/dashboard/sources");
    await expect(
      page.getByText(/enter your token|connect/i).first()
    ).toBeVisible();
  });
});
