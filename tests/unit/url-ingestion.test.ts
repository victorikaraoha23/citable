import { describe, expect, it } from "vitest";
import { isPublicIp, fetchUrlText } from "@/lib/ingest/fetch-url";
import { extractTextFromPdf } from "@/lib/ingest/parse-pdf";

describe("URL import network safeguards", () => {
  it("allows ordinary public IP addresses", () => {
    expect(isPublicIp("8.8.8.8")).toBe(true);
    expect(isPublicIp("1.1.1.1")).toBe(true);
    expect(isPublicIp("2606:4700:4700::1111")).toBe(true);
  });

  it("blocks private, loopback, link-local, and reserved IPv4 ranges", () => {
    for (const address of ["10.0.0.1", "127.0.0.1", "169.254.10.2", "172.16.0.1", "192.168.1.2", "100.64.0.1", "224.0.0.1", "203.0.113.4", "192.88.99.1"]) {
      expect(isPublicIp(address)).toBe(false);
    }
  });

  it("blocks non-global IPv6 ranges", () => {
    for (const address of ["::1", "fe80::1", "fc00::1", "ff02::1", "2001:db8::1", "2001:20::1", "2001:3::1", "2001:100::1", "2001:1f0::1", "2002:0808:0808::1", "3fff::1", "3fff:0fff::1"]) {
      expect(isPublicIp(address)).toBe(false);
    }
  });

  it("rejects local, credentialed, and non-http URLs before making a request", async () => {
    await expect(fetchUrlText("http://localhost/admin")).rejects.toThrow(/private or local/i);
    await expect(fetchUrlText("http://127.0.0.1/")).rejects.toThrow(/not allowed/i);
    await expect(fetchUrlText("https://user:pass@example.com/")).rejects.toThrow(/public HTTP or HTTPS/i);
    await expect(fetchUrlText("file:///etc/passwd")).rejects.toThrow(/public HTTP or HTTPS/i);
  });
});

describe("PDF import validation", () => {
  it("rejects non-PDF content", async () => {
    await expect(extractTextFromPdf(Buffer.from("not a pdf"))).rejects.toThrow(/valid PDF/i);
  });
});
