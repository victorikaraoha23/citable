import { describe, it, expect } from "vitest";
import { extractTextFromHtml } from "@/lib/ingest/parse-url";

describe("extractTextFromHtml", () => {
  it("extracts visible text from HTML", () => {
    const html = `
      <html>
        <head><title>Test Page</title></head>
        <body>
          <nav>Navigation</nav>
          <main>
            <h1>Help Article</h1>
            <p>This is the answer you need.</p>
          </main>
          <script>console.log('ignore me');</script>
          <style>body { color: red; }</style>
        </body>
      </html>
    `;
    const text = extractTextFromHtml(html);
    expect(text).toContain("Help Article");
    expect(text).toContain("This is the answer you need.");
    expect(text).not.toContain("console.log");
    expect(text).not.toContain("color: red");
  });

  it("returns empty string for empty HTML", () => {
    expect(extractTextFromHtml("")).toBe("");
  });

  it("handles HTML with no body content", () => {
    expect(extractTextFromHtml("<html><head></head><body></body></html>")).toBe("");
  });
});
