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
    await page.getByRole("button", { name: "Website" }).click();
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
    await page.getByRole("button", { name: "Files" }).click();
    await page.locator('input[type="file"]').setInputFiles({ name: "guide.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%test") });
    await page.getByRole("button", { name: /add to knowledge base/i }).click();
    await expect(page.getByRole("status")).toContainText("guide.pdf was added");
    expect(contentType).toContain("multipart/form-data");
  });
  test("rejects a PDF larger than the documented limit before uploading", async ({ page }) => {
    let submitted = false;
    await page.route("**/api/sources", route => { if (route.request().method() === "POST") submitted = true; return route.fulfill({ json: { sources: [] } }); });
    await page.goto("/dashboard/sources");
    await page.getByRole("button", { name: "Files" }).click();
    await page.locator('input[type="file"]').setInputFiles({ name: "large.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(4 * 1024 * 1024 + 1, 1) });
    await page.getByRole("button", { name: /add to knowledge base/i }).click();
    await expect(page.getByRole("alert")).toContainText("exceeds the 4 MB limit");
    expect(submitted).toBe(false);
  });

  test("preserves document content when the server rejects an import", async ({ page }) => {
    await page.route("**/api/sources", route => route.request().method() === "GET"
      ? route.fulfill({ json: { sources: [] } })
      : route.fulfill({ status: 500, json: { error: { message: "Citable could not finish processing this document. No partial source was saved. Please try again." } } }));
    await page.goto("/dashboard/sources");
    await page.getByRole("button", { name: "Markdown" }).click();
    await page.getByLabel(/document title/i).fill("Support policy");
    await page.getByLabel(/document content/i).fill("Customers can contact support at help@example.com.");
    await page.getByRole("button", { name: /add to knowledge base/i }).click();
    await expect(page.getByRole("alert")).toContainText("No partial source was saved");
    await expect(page.getByLabel(/document title/i)).toHaveValue("Support policy");
    await expect(page.getByLabel(/document content/i)).toHaveValue("Customers can contact support at help@example.com.");
  });

  test("opens source details and retries a failed source", async ({ page }) => {
    let retried = false;
    await page.route("**/api/sources?**", route => route.fulfill({ json: { sources: [{
      id: "failed-source", title: "prismbyte.site", kind: "website", status: retried ? "queued" : "failed",
      addedAt: new Date().toISOString(), errorCode: "INGESTION_FAILED",
      errorMessage: "Citable could not read this website. Check that the URL is public, does not require sign-in, and allows automated requests.",
      canonicalUrl: "https://prismbyte.site",
    }] } }));
    await page.route("**/api/sources/failed-source/retry?**", async route => {
      retried = true;
      return route.fulfill({ status: 202, json: { ok: true, status: "queued" } });
    });
    await page.goto("/dashboard/sources");
    await page.getByRole("button", { name: /prismbyte\.site.*needs attention/i }).click();
    await expect(page.getByRole("alert")).toContainText("Check that the URL is public");
    await page.getByRole("button", { name: "Retry processing" }).click();
    await expect(page.getByText("prismbyte.site was queued for processing again.")).toBeVisible();
  });

  test("allows selecting multiple files in one batch", async ({ page }) => {
    await page.goto("/dashboard/sources");
    await page.getByRole("button", { name: "Files" }).click();
    const input = page.locator('input[type="file"]');
    await expect(input).toHaveAttribute("multiple", "");
    await input.setInputFiles([
      { name: "one.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 one") },
      { name: "two.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 two") },
    ]);
    await expect(page.getByText("2 files selected")).toBeVisible();
  });

  test("shows a retry state when the source list cannot be loaded", async ({ page }) => {
    let attempts = 0;
    await page.route("**/api/sources?**", route => {
      attempts += 1;
      return attempts === 1
        ? route.fulfill({ status: 500, json: { error: { message: "Could not load your sources." } } })
        : route.fulfill({ json: { sources: [] } });
    });
    await page.goto("/dashboard/sources");
    await expect(page.getByRole("alert")).toContainText("Could not load your sources");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("Your library is empty")).toBeVisible();
  });

  test("removes a source from the library and calls the workspace-scoped delete API", async ({ page }) => {
    let removed = false;
    await page.route("**/api/sources?**", route => route.fulfill({
      json: { sources: removed ? [] : [{
        id: "source-to-remove",
        title: "Old refund policy",
        kind: "md",
        status: "ready",
        addedAt: new Date().toISOString(),
      }] },
    }));
    await page.route("**/api/sources/source-to-remove?**", async route => {
      expect(route.request().method()).toBe("DELETE");
      expect(route.request().url()).toContain("workspaceId=");
      removed = true;
      return route.fulfill({ json: { ok: true, storageCleanupPending: false } });
    });
    page.on("dialog", dialog => dialog.accept());
    await page.goto("/dashboard/sources");
    await page.getByRole("button", { name: /old refund policy.*ready/i }).click();
    await page.getByRole("button", { name: "Remove source" }).click();
    await expect(page.getByText("Old refund policy was removed from your sources.")).toBeVisible();
    await expect(page.getByText("Your library is empty")).toBeVisible();
  });

});
