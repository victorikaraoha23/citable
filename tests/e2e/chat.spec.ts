import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { mockWorkspaceList, selectWorkspace } from "./helpers";

const authState = process.env.PLAYWRIGHT_AUTH_STATE;
const hasAuthState = Boolean(authState && existsSync(resolve(authState)));

test.describe("Ask Citable", () => {
  test.skip(!hasAuthState, "Requires PLAYWRIGHT_AUTH_STATE from a WorkOS test account.");
  test.beforeEach(async ({ page }) => { await selectWorkspace(page); await mockWorkspaceList(page); });

  test("submits a question and displays the answer with exact source citations", async ({ page }) => {
    await page.route("**/api/ask", route => route.fulfill({ json: {
      answer: "Customers can request a refund within 30 days.",
      confidence: 94,
      covered: true,
      gap: null,
      citations: [{ chunkId: "c1", sourceId: "s1", sourceTitle: "Refund policy", anchor: "refund-policy#section-2", quote: "Customers may request a refund within 30 days." }],
    } }));
    await page.goto("/dashboard/chat");
    await page.getByRole("textbox", { name: "Ask a question" }).fill("What is our refund policy?");
    await page.getByRole("button", { name: /ask citable/i }).click();
    await expect(page.getByText("Customers can request a refund within 30 days.")).toBeVisible();
    await expect(page.getByText("Refund policy").last()).toBeVisible();
    await expect(page.getByText(/Customers may request a refund within 30 days/)).toBeVisible();
    await expect(page.getByText("Source-backed")).toBeVisible();
  });

  test("shows a knowledge-gap notice when an answer is not supported", async ({ page }) => {
    await page.route("**/api/ask", route => route.fulfill({ json: {
      answer: "I could not find enough information in the approved sources.", confidence: 8, covered: false,
      gap: { id: "gap-1", reason: "not_covered", status: "open" }, citations: [],
    } }));
    await page.goto("/dashboard/chat");
    await page.getByRole("textbox", { name: "Ask a question" }).fill("Do you refund annual subscriptions?");
    await page.getByRole("button", { name: /ask citable/i }).click();
    await expect(page.getByText("Needs documentation")).toBeVisible();
    await expect(page.getByText("Knowledge gap recorded")).toBeVisible();
    await expect(page.getByRole("link", { name: /review knowledge gap/i })).toHaveAttribute("href", "/dashboard/gaps");
  });

  test("lets the workspace owner replace an unsupported AI answer with a draft", async ({ page }) => {
    let savedPayload: Record<string, unknown> | null = null;
    await page.route("**/api/ask", route => route.fulfill({ json: {
      answer: "I don't have enough confirmed detail to answer that accurately just yet.",
      confidence: 8, covered: false, gap: { id: "gap-manual", reason: "not_covered", status: "open" }, citations: [],
    } }));
    await page.route("**/api/gaps/gap-manual/draft", async route => {
      savedPayload = route.request().postDataJSON();
      return route.fulfill({ json: { draft: { id: "draft-manual" }, gap: { id: "gap-manual", status: "drafted" } } });
    });
    await page.goto("/dashboard/chat");
    await page.getByRole("textbox", { name: "Ask a question" }).fill("What is the warranty period?");
    await page.getByRole("button", { name: /ask citable/i }).click();
    await expect(page.getByText("I don't have enough confirmed detail to answer that accurately just yet.")).toBeVisible();
    await page.getByRole("button", { name: /clear generated answer and write your own/i }).click();
    await expect(page.getByText("I don't have enough confirmed detail to answer that accurately just yet.")).toHaveCount(0);
    const editor = page.getByRole("textbox", { name: "Your corrected answer" });
    await editor.fill("All products include a two-year warranty from the purchase date.");
    await page.getByRole("button", { name: "Save as draft" }).click();
    await expect(page.getByText(/saved as a draft/i)).toBeVisible();
    await expect.poll(() => savedPayload).toMatchObject({
      workspaceId: "11111111-1111-4111-8111-111111111111",
      title: "What is the warranty period?",
      body: "All products include a two-year warranty from the purchase date.",
    });
  });

  test("keeps the question available and reports API failures", async ({ page }) => {
    await page.route("**/api/ask", route => route.fulfill({ status: 503, json: { error: { message: "Temporarily unavailable" } } }));
    await page.goto("/dashboard/chat");
    const input = page.getByRole("textbox", { name: "Ask a question" });
    await input.fill("How do I cancel?");
    await page.getByRole("button", { name: /ask citable/i }).click();
    await expect(page.getByRole("alert")).toContainText("Temporarily unavailable");
    await expect(input).toHaveValue("How do I cancel?");
  });
});
