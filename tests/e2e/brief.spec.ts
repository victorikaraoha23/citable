import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { mockWorkspaceList, selectWorkspace } from "./helpers";

const authState = process.env.PLAYWRIGHT_AUTH_STATE;
const hasAuthState = Boolean(authState && existsSync(resolve(authState)));

test.describe("Weekly brief", () => {
  test.skip(!hasAuthState, "Requires PLAYWRIGHT_AUTH_STATE from a WorkOS test account.");
  test.beforeEach(async ({ page }) => { await selectWorkspace(page); await mockWorkspaceList(page); });

  test("renders an empty activity state with next-step links", async ({ page }) => {
    await page.route("**/api/brief?**", route => route.fulfill({ json: { periodStart: "2026-12-15T00:00:00.000Z", periodEnd: "2026-12-22T00:00:00.000Z", gapsOpened: 0, gapsClosed: 0, newDocs: 0, topQuestions: [] } }));
    await page.goto("/dashboard/brief");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Weekly brief");
    await expect(page.getByText("Your first brief is waiting for activity")).toBeVisible();
    await expect(page.getByRole("link", { name: /add documents/i })).toHaveAttribute("href", "/dashboard/sources");
  });

  test("renders activity metrics and top questions", async ({ page }) => {
    await page.route("**/api/brief?**", route => route.fulfill({ json: { periodStart: "2026-12-15T00:00:00.000Z", periodEnd: "2026-12-22T00:00:00.000Z", gapsOpened: 4, gapsClosed: 2, newDocs: 3, topQuestions: [{ question: "How do I reset my password?", count: 8 }] } }));
    await page.goto("/dashboard/brief");
    await expect(page.getByText("Gaps opened")).toBeVisible();
    await expect(page.getByText("How do I reset my password?")).toBeVisible();
    await expect(page.getByText("8x")).toBeVisible();
  });
});
