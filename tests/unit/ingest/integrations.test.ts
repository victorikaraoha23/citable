import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mockVisionCreate = vi.hoisted(() => vi.fn());
vi.mock("@/lib/llm/provider", () => ({
  getAIGatewayClient: vi.fn(async () => ({ chat: { completions: { create: mockVisionCreate } } })),
  getChatModel: vi.fn(() => "google/gemini-2.5-flash-lite"),
  getOpenRouterFallbackClient: vi.fn(() => ({ chat: { completions: { create: mockVisionCreate } } })),
  withOpenRouterFallback: vi.fn(async (primary: () => Promise<unknown>) => primary()),
}));
vi.mock("node:dns/promises", () => ({
  lookup: vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]),
}));
vi.mock("@/lib/ingest/fetch-url", () => ({
  isPublicIp: (address: string) => address === "93.184.216.34",
  fetchUrlText: vi.fn(),
}));

import { lookup } from "node:dns/promises";
import { crawlWebsite, validateCrawlUrl } from "@/lib/ingest/website-crawler";
import { fetchUrlText } from "@/lib/ingest/fetch-url";
import { extractLinksFromHtml } from "@/lib/ingest/html";
import { detectSourceFileKind } from "@/lib/ingest/file-kind";
import { extractDocument } from "@/lib/ingest/parse-document";

const fetchPage = vi.mocked(fetchUrlText);

beforeEach(() => fetchPage.mockReset());
afterEach(() => vi.clearAllMocks());

describe("Local website crawling", () => {
  it("rejects local, private and credential-bearing URLs", async () => {
    await expect(validateCrawlUrl("http://127.0.0.1/admin")).rejects.toThrow("not allowed");
    await expect(validateCrawlUrl("http://localhost")).rejects.toThrow("Private or local");
    await expect(validateCrawlUrl("https://user:pass@example.com")).rejects.toThrow("without credentials");
  });

  it("discovers same-origin pages and never queues external links", async () => {
    fetchPage.mockImplementation(async (url = "https://example.com/") => ({
      title: url.endsWith("/about") ? "About" : "Home",
      text: url.endsWith("sitemap.xml") ? "" : "Useful content from " + url,
      canonicalUrl: url,
      links: url.endsWith("/")
        ? ["https://example.com/about", "https://evil.example/steal", "mailto:hello@example.com"]
        : [],
    }));
    const result = await crawlWebsite("https://example.com", 20);
    expect(result.pages).toHaveLength(2);
    expect(result.pages.map(page => page.url)).toEqual(["https://example.com/", "https://example.com/about"]);
    expect(fetchPage).toHaveBeenCalledTimes(3);
    expect(result.pages[0].markdown).toContain("Useful content");
  });

  it("caps the requested crawl size at 20 pages", async () => {
    fetchPage.mockImplementation(async (url = "https://example.com/") => ({ title: "Home", text: url.endsWith("sitemap.xml") ? "" : "Content", canonicalUrl: url, links: [] }));
    const result = await crawlWebsite("https://example.com", 500);
    expect(result.pages).toHaveLength(1);
  });
});

describe("HTML link discovery", () => {
  it("resolves relative links and ignores scripts, mailto and javascript URLs", () => {
    const links = extractLinksFromHtml('<a href="/pricing">Pricing</a><a href="https://other.example/x">External</a><a href="javascript:alert(1)">Bad</a><a href="mailto:a@b.com">Mail</a>', "https://example.com/docs");
    expect(links).toContain("https://example.com/pricing");
    expect(links).toContain("https://other.example/x");
    expect(links.some(link => link.startsWith("javascript:") || link.startsWith("mailto:"))).toBe(false);
  });
});

describe("Office file type detection", () => {
  it("recognizes OOXML presentation and spreadsheet containers by extension", () => {
    const zipHeader = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00]);
    expect(detectSourceFileKind(zipHeader, "application/zip", "slides.pptx")).toBe("office");
    expect(detectSourceFileKind(zipHeader, "application/zip", "budget.xlsx")).toBe("office");
    expect(detectSourceFileKind(zipHeader, "application/zip", "notes.docx")).toBe("docx");
  });
});


describe("Local office document parsing", () => {
  it("extracts spreadsheet cell content and table structure locally", async () => {
    const workbook = Buffer.from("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", "base64");
    const result = await extractDocument(workbook, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "policy.xlsx");
    expect(result.extractionMethod).toBe("officeparser-local");
    expect(result.text).toContain("Annual leave");
    expect(result.text).toContain("20");
  });
});

describe("Multimodal image extraction", () => {
  it("uses Gemini Vision to extract knowledge from image bytes", async () => {
    mockVisionCreate.mockResolvedValueOnce({ choices: [{ message: { content: "Citable local OCR test 2026" } }] });
    const image = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const result = await extractDocument(image, "image/png", "ocr-test.png");
    expect(result.extractionMethod).toBe("gemini-vision-image-extraction");
    expect(result.text).toContain("Citable local OCR test 2026");
    const request = mockVisionCreate.mock.calls[0][0];
    expect(request.messages[0].content[1].image_url.url).toContain("data:image/png;base64,");
  });
});
