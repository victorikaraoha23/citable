import { describe, expect, it } from "vitest";
import { analyzeApiUsage } from "@/lib/integrations/analyze-api-usage";

describe("analyzeApiUsage", () => {
  it("finds Stripe SDK methods with source locations", () => {
    const content = 'import Stripe from "stripe";\nconst stripe = new Stripe("sk_test");\nexport async function charge() {\n  return stripe.paymentIntents.create({ amount: 1000, currency: "usd" });\n}';
    const result = analyzeApiUsage([{ path: "src/billing.ts", content }]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ provider: "stripe", referenceType: "sdk_method", identifier: "paymentIntents.create", filePath: "src/billing.ts", startLine: 4, symbol: "charge" });
  });
  it("finds Octokit calls and literal GitHub endpoints", () => {
    const content = 'import { Octokit } from "@octokit/rest";\nconst octokit = new Octokit();\nasync function load() {\n await octokit.rest.repos.get({ owner: "a", repo: "b" });\n await fetch("https://api.github.com/repos/a/b");\n}';
    const result = analyzeApiUsage([{ path: "src/github.ts", content }]);
    expect(result.some(x => x.provider === "github" && x.identifier === "rest.repos.get")).toBe(true);
    expect(result.some(x => x.provider === "github" && x.identifier === "https://api.github.com/repos/a/b")).toBe(true);
  });
  it("ignores unrelated URLs and non-code files", () => {
    const result = analyzeApiUsage([{ path: "src/docs.ts", content: 'const url = "https://example.com/api";' }, { path: "README.md", content: "https://api.stripe.com/v1/charges" }]);
    expect(result).toEqual([]);
  });
  it("detects literal endpoints even without an SDK import", () => {
    const result = analyzeApiUsage([{ path: "src/client.ts", content: 'fetch("https://api.stripe.com/v1/customers");' }]);
    expect(result).toHaveLength(1);
    expect(result[0].provider).toBe("stripe");
  });
});
