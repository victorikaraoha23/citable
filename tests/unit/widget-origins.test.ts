import { describe, expect, it } from "vitest";
import { isAllowedWidgetOrigin, normalizeOrigin } from "@/lib/widget/origins";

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

  it("requires an exact normalized origin match", () => {
    expect(isAllowedWidgetOrigin("https://example.com", ["https://example.com"])).toBe(true);
    expect(isAllowedWidgetOrigin("https://sub.example.com", ["https://example.com"])).toBe(false);
    expect(isAllowedWidgetOrigin("https://example.com.evil.test", ["https://example.com"])).toBe(false);
    expect(isAllowedWidgetOrigin(null, ["https://example.com"])).toBe(false);
  });
});
