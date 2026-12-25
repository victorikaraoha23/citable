import { describe, expect, it } from "vitest";
import { isAllowedWidgetOrigin, isSameWebsiteOrigin, normalizeOrigin } from "@/lib/widget/origins";

describe("widget origin allowlist", () => {
  it("normalizes valid HTTP and HTTPS origins", () => {
    expect(normalizeOrigin("https://example.com")).toBe("https://example.com");
    expect(normalizeOrigin("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it("rejects paths, credentials, unsupported protocols, and malformed values", () => {
    expect(normalizeOrigin("https://example.com/help")).toBeNull();
    expect(normalizeOrigin("https://user:pass@example.com")).toBeNull();
    expect(normalizeOrigin("javascript:alert(1)")).toBeNull();
    expect(normalizeOrigin("not a URL")).toBeNull();
  });

  it("treats only matching www and non-www origins as one website", () => {
    expect(isSameWebsiteOrigin("https://example.com", "https://www.example.com")).toBe(true);
    expect(isSameWebsiteOrigin("https://support.example.com", "https://www.support.example.com")).toBe(true);
    expect(isSameWebsiteOrigin("https://example.com", "https://support.example.com")).toBe(false);
    expect(isSameWebsiteOrigin("https://example.com", "http://www.example.com")).toBe(false);
    expect(isSameWebsiteOrigin("https://example.com", "https://www.example.com:8443")).toBe(false);
  });

  it("allows only exact origins belonging to the configured website", () => {
    const pair = ["https://example.com", "https://www.example.com"];
    expect(isAllowedWidgetOrigin("https://example.com", pair)).toBe(true);
    expect(isAllowedWidgetOrigin("https://www.example.com", pair)).toBe(true);
    expect(isAllowedWidgetOrigin("https://sub.example.com", ["https://example.com"])).toBe(false);
    expect(isAllowedWidgetOrigin("https://example.com.evil.test", ["https://example.com"])).toBe(false);
    expect(isAllowedWidgetOrigin(null, ["https://example.com"])).toBe(false);
  });

  it("fails closed for legacy or malformed multi-website allowlists", () => {
    expect(isAllowedWidgetOrigin("https://one.com", ["https://one.com", "https://two.com"])).toBe(false);
    expect(isAllowedWidgetOrigin("https://one.com", ["https://one.com", "https://www.one.com", "https://one.com:8443"])).toBe(false);
    expect(isAllowedWidgetOrigin("https://one.com", ["https://one.com", "https://one.com"])).toBe(false);
  });
});
