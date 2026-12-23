import { describe, it, expect } from "vitest";
import { extractTextFromHtml } from "@/lib/ingest/parse-url";
import { extractPageContentFromHtml } from "@/lib/ingest/html";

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


describe("extractPageContentFromHtml", () => {
  it("prefers main content and excludes navigation, scripts, forms, and decorative markup", () => {
    const result = extractPageContentFromHtml(`
      <html><head><title>Support guide</title></head><body>
        <header>Site header</header><nav>Navigation links</nav>
        <main><h1>Reset your password</h1><p>Open settings and choose reset password.</p><script>secret()</script><aside>Related links</aside><form>Search</form><svg><text>icon</text></svg></main>
        <footer>Footer text</footer>
      </body></html>
    `, "example.com");
    expect(result.title).toBe("Support guide");
    expect(result.text).toContain("Reset your password");
    expect(result.text).toContain("choose reset password");
    for (const excluded of ["Site header", "Navigation links", "secret()", "Related links", "Search", "icon", "Footer text"]) {
      expect(result.text).not.toContain(excluded);
    }
  });

  it("falls back to body text and then the hostname when title and h1 are missing", () => {
    const result = extractPageContentFromHtml("<html><body><p>Readable page content</p></body></html>", "example.com");
    expect(result.title).toBe("example.com");
    expect(result.text).toContain("Readable page content");
  });
});
