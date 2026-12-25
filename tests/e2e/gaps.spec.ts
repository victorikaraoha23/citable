import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { mockWorkspaceList, selectWorkspace } from "./helpers";

const authState = process.env.PLAYWRIGHT_AUTH_STATE;
const hasAuthState = Boolean(authState && existsSync(resolve(authState)));

test.describe("Knowledge-gap review workflow", () => {
  test.skip(!hasAuthState, "Requires PLAYWRIGHT_AUTH_STATE from a WorkOS test account.");
  test.beforeEach(async ({ page }) => { await selectWorkspace(page); await mockWorkspaceList(page); });

  test("shows the empty state when no gaps exist", async ({ page }) => {
    await page.route("**/api/gaps?**", route => route.fulfill({ json: { gaps: [] } }));
    await page.goto("/dashboard/gaps");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Knowledge gaps");
    await expect(page.getByText("No open knowledge gaps")).toBeVisible();
  });

  test("generates, edits, saves, and approves a suggested answer", async ({ page }) => {
    let draftCreated = false;
    let savedDraft = false;
    let approved = false;
    const gap = { id: "gap-1", questionText: "Can annual plans be refunded?", answerText: "", confidence: 12, reason: "not_covered", status: draftCreated ? "drafted" : "open", draftId: draftCreated ? "draft-1" : null, draft: draftCreated ? { title: "Annual refunds", body: "Annual plans are refundable within 14 days.", notes: "Review the timeframe." } : null };
    await page.route("**/api/gaps?**", route => route.fulfill({ json: { gaps: [{ ...gap, status: approved ? "closed" : draftCreated ? "drafted" : "open", draftId: draftCreated ? "draft-1" : null, draft: draftCreated ? { title: "Annual refunds", body: "Annual plans are refundable within 14 days.", notes: "Review the timeframe." } : null }] } }));
    await page.route("**/api/gaps/gap-1/draft", async route => { draftCreated = true; return route.fulfill({ json: { draft: { id: "draft-1" } } }); });
    await page.route("**/api/drafts/draft-1", async route => { if (route.request().method() === "PATCH") savedDraft = true; return route.fulfill({ json: { draft: { id: "draft-1" } } }); });
    await page.route("**/api/drafts/approve", async route => { approved = true; return route.fulfill({ json: { success: true, reanswer: { answer: "Annual plans are refundable within 14 days.", covered: true, confidence: 0.94, citations: [{ sourceTitle: "Annual refunds", quote: "Annual plans are refundable within 14 days." }] } } }); });

    await page.goto("/dashboard/gaps");
    await expect(page.getByText("Can annual plans be refunded?")).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "Gap assessment confidence" })).toHaveAttribute("aria-valuenow", "12");
    await page.getByRole("button", { name: /generate suggested answer/i }).click();
    await expect(page.getByLabel("Title")).toHaveValue("Annual refunds");
    await page.getByLabel("Answer").fill("Annual plans can be refunded within 14 days of purchase.");
    await page.getByRole("button", { name: /approve and add to knowledge/i }).click();
    await expect.poll(() => savedDraft).toBe(true);
    await expect.poll(() => approved).toBe(true);
    await expect(page.getByText("Original question re-answered")).toBeVisible();
    await expect(page.getByText("Annual plans are refundable within 14 days.")).toBeVisible();
    await expect(page.getByText("Original question re-answered")).toBeVisible();
    await expect(page.getByText("Annual plans are refundable within 14 days.")).toBeVisible();
  });
});
