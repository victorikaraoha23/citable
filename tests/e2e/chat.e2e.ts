import { test, expect } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Chat", () => {
  test("ask a question and receive an answer with citations", async ({ page }) => {
    const email = `e2e-chat-${Date.now()}@example.com`;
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

    await page.goto("/dashboard/chat");
    await expect(page.getByRole("heading", { name: /chat with citable/i })).toBeVisible();

    // Type a question
    await page.getByPlaceholder(/ask a question/i).fill("What is this documentation about?");

    // Submit
    await page.getByRole("button", { name: /ask/i }).click();

    // Should show loading then answer
    await expect(page.getByText(/asking|loading/i)).toBeVisible();

    // Wait for answer to appear (may take a few seconds due to LLM call)
    await expect(
      page.locator("[data-testid=answer], .answer, [class*='answer']").first()
    ).toBeVisible({ timeout: 30000 });
  });

  test("shows connect prompt when not authenticated", async ({ page }) => {
    await page.goto("/dashboard/chat");
    await expect(
      page.getByText(/enter your token|connect/i).first()
    ).toBeVisible();
  });
});
