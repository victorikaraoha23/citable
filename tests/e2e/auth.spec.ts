import { test, expect } from "@playwright/test";

const protectedRoutes = ["/dashboard", "/dashboard/chat", "/dashboard/sources", "/dashboard/gaps", "/dashboard/brief", "/dashboard/widget"];

test.describe("WorkOS authentication boundaries", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("sign-in page renders Citable's branded experience", async ({ request }) => {
    const response = await request.get("/sign-in");
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain("WELCOME BACK");
    expect(html).toContain("Your knowledge,");
    expect(html).toContain("/api/auth/sign-in");
  });

  test("sign-up page renders Citable's branded experience", async ({ request }) => {
    const response = await request.get("/sign-up");
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain("GET STARTED");
    expect(html).toContain("Make every answer");
    expect(html).toContain("/api/auth/sign-up");
  });

  test("sign-in action issues a WorkOS authorization redirect", async ({ request }) => {
    const response = await request.get("/api/auth/sign-in", { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    const location = response.headers().location;
    expect(location).toMatch(/^https:\/\/api\.workos\.com\/user_management\/authorize\?/);
    expect(new URL(location).searchParams.get("client_id")).toBeTruthy();
    expect(new URL(location).searchParams.get("screen_hint")).toBe("sign-in");
  });

  test("sign-up action issues a WorkOS registration redirect", async ({ request }) => {
    const response = await request.get("/api/auth/sign-up", { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    const location = response.headers().location;
    expect(location).toMatch(/^https:\/\/api\.workos\.com\/user_management\/authorize\?/);
    expect(new URL(location).searchParams.get("client_id")).toBeTruthy();
    expect(new URL(location).searchParams.get("screen_hint")).toBe("sign-up");
  });

  for (const route of protectedRoutes) {
    test(`${route} redirects unauthenticated visitors to sign-in`, async ({ request }) => {
      const response = await request.get(route, { maxRedirects: 0 });
      expect(response.status(), route).toBe(307);
      expect(response.headers().location).toBe("/sign-in");
    });
  }

  test("workspace APIs reject anonymous reads and writes", async ({ request }) => {
    expect((await request.get("/api/workspaces")).status()).toBe(401);
    expect((await request.post("/api/workspaces", { data: { name: "Should not exist" } })).status()).toBe(401);
    const id = "11111111-1111-4111-8111-111111111111";
    for (const path of [`/api/sources?workspaceId=${id}`, `/api/gaps?workspaceId=${id}`, `/api/brief?workspaceId=${id}`, `/api/widget/config?workspaceId=${id}`]) {
      expect((await request.get(path)).status(), path).toBe(403);
    }
    const writes = [
      ["/api/sources", { workspaceId: id, title: "No access", kind: "md", content: "private" }],
      ["/api/ask", { workspaceId: id, question: "Read private data" }],
      ["/api/widget/config", { workspaceId: id, allowedOrigins: ["https://example.com"] }],
      ["/api/gaps/gap-1/draft", { workspaceId: id }],
      ["/api/drafts/draft-1", { workspaceId: id, title: "No access", body: "No access" }],
      ["/api/drafts/approve", { workspaceId: id, draftId: "draft-1" }],
      ["/api/workspaces/claim", { workspaceId: id, accessKey: "not-a-real-key" }],
    ] as const;
    for (const [path, data] of writes) {
      const method = path.includes("/api/drafts/draft-") ? "PATCH" : "POST";
      const response = await request.fetch(path, { method, data });
      expect(response.status(), `${method} ${path}`).toBe(path === "/api/workspaces/claim" ? 401 : 403);
    }
  });

  test("sign-out cannot be triggered by a prefetched GET request", async ({ request }) => {
    const response = await request.get("/sign-out", { maxRedirects: 0 });
    expect(response.status()).toBe(405);
    expect(response.headers().allow).toBe("POST");
  });

  test("health endpoint is reachable without account authentication", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ status: "ok", service: "citable" });
  });
});
