import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { mockWorkspaceList, selectWorkspace } from "./helpers";

const authState = process.env.PLAYWRIGHT_AUTH_STATE;
const hasAuthState = Boolean(authState && existsSync(resolve(authState)));

test.describe("Source library", () => {
  test.skip(!hasAuthState, "Requires PLAYWRIGHT_AUTH_STATE from a WorkOS test account.");
  test.beforeEach(async ({ page }) => {
    await selectWorkspace(page);
    await mockWorkspaceList(page);
    await page.route("**/api/sources?**", route => route.fulfill({ json: { sources: [] } }));
  });

  test("imports Markdown through the UI and renders the returned source", async ({ page }) => {
    let imported = false;
    await page.route("**/api/sources?**", route => route.fulfill({ json: { sources: imported ? [{ id: "s1", title: "Refund policy", kind: "md", status: "ready", addedAt: new Date().toISOString() }] : [] } }));
    await page.route("**/api/sources", async route => {
      if (route.request().method() === "POST") imported = true;
      return route.fulfill({ status: 201, json: { source: { id: "s1", title: "Refund policy", kind: "md", status: "ready" }, chunkCount: 1 } });
    });
    await page.goto("/dashboard/sources");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sources");
    await page.getByRole("button", { name: "Markdown" }).click();
    await page.getByLabel(/document title/i).fill("Refund policy");
    await page.getByLabel(/document content/i).fill("# Refunds\n\nCustomers may request a refund within 30 days.");
    await page.getByRole("button", { name: /add to knowledge base/i }).click();
    await expect(page.getByRole("status")).toContainText("Refund policy was added");
    await expect(page.getByText("Refund policy").last()).toBeVisible();
  });

  test("imports a public URL through the source form", async ({ page }) => {
    await page.route("**/api/sources", async route => {
      if (route.request().method() === "GET") return route.fulfill({ json: { sources: [] } });
      return route.fulfill({ status: 201, json: { source: { id: "url1", title: "Help centre", kind: "url", status: "ready" }, chunkCount: 2 } });
    });
    await page.goto("/dashboard/sources");
    await page.getByRole("button", { name: "Website URL" }).click();
    await page.getByLabel(/public webpage url/i).fill("https://docs.example.com/help");
    await page.getByRole("button", { name: /add to knowledge base/i }).click();
    await expect(page.getByRole("status")).toContainText("Help centre was added");
  });

  test("validates an empty Markdown document before sending a request", async ({ page }) => {
    let submitted = false;
    await page.route("**/api/sources", route => { submitted = true; return route.fulfill({ status: 400, json: { error: { message: "Unexpected request" } } }); });
    await page.goto("/dashboard/sources");
    await page.getByRole("button", { name: "Markdown" }).click();
    await page.getByLabel(/document title/i).fill("Empty source");
    await page.getByRole("button", { name: /add to knowledge base/i }).click();
    await expect(page.getByRole("alert")).toContainText("Paste the document content");
    expect(submitted).toBe(false);
  });

  test("PDF import submits multipart form data", async ({ page }) => {
    let contentType = "";
    await page.route("**/api/sources", async route => {
      if (route.request().method() === "GET") return route.fulfill({ json: { sources: [] } });
      contentType = route.request().headers()["content-type"] || "";
      return route.fulfill({ status: 201, json: { source: { id: "pdf1", title: "guide.pdf", kind: "pdf", status: "ready" }, chunkCount: 1 } });
    });
    await page.goto("/dashboard/sources");
    await page.getByRole("button", { name: "PDF" }).click();
    await page.locator('input[type="file"]').setInputFiles({ name: "guide.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%test") });
    await page.getByRole("button", { name: /add to knowledge base/i }).click();
    await expect(page.getByRole("status")).toContainText("guide.pdf was added");
    expect(contentType).toContain("multipart/form-data");
  });
});
