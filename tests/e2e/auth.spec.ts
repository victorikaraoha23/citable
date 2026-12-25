import { test, expect } from "@playwright/test";

const protectedRoutes = ["/dashboard", "/dashboard/chat", "/dashboard/sources", "/dashboard/gaps", "/dashboard/brief", "/dashboard/widget"];

test.describe("WorkOS authentication boundaries", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("sign-in page renders Citable's first-party authentication form", async ({ request }) => {
    const response = await request.get("/sign-in");
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain("WELCOME BACK");
    expect(html).toContain("Your knowledge,");
    expect(html).toContain("Email address");
    expect(html).toContain("Password");
    expect(html).toContain("Sign in");
    expect(html).not.toContain("Continue to sign in");
  });

  test("sign-up page renders Citable's first-party registration form", async ({ request }) => {
    const response = await request.get("/sign-up");
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain("GET STARTED");
    expect(html).toContain("Make every answer");
    expect(html).toContain("First name");
    expect(html).toContain("Last name");
    expect(html).toContain("Create account");
  });

  test("password recovery page is available without authentication", async ({ request }) => {
    const response = await request.get("/forgot-password");
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain("ACCOUNT RECOVERY");
    expect(html).toContain("Send reset instructions");
  });

  test("credential endpoints reject GET requests and hosted SSO routes are absent", async ({ request }) => {
    expect((await request.get("/api/auth/sign-in", { maxRedirects: 0 })).status()).toBe(405);
    expect((await request.get("/api/auth/sign-up", { maxRedirects: 0 })).status()).toBe(405);
    expect((await request.get("/api/auth/sso", { maxRedirects: 0 })).status()).toBe(404);
    expect((await request.get("/callback", { maxRedirects: 0 })).status()).toBe(404);
  });

  test("authentication endpoints reject cross-origin requests but accept the current host origin", async ({ request }) => {
    const body = { email: "person@example.com", password: "not-a-real-password", firstName: "Test", lastName: "User" };
    expect((await request.post("/api/auth/sign-in", { headers: { origin: "https://attacker.example" }, data: body })).status()).toBe(403);
    expect((await request.post("/api/auth/sign-up", { headers: { origin: "https://attacker.example" }, data: body })).status()).toBe(403);

    const page = await request.get("/sign-in");
    const sameOrigin = new URL(page.url()).origin;
    const sameOriginResponse = await request.post("/api/auth/sign-in", {
      headers: { origin: sameOrigin },
      data: { email: "person@example.com", password: "not-a-real-password" },
    });
    expect(sameOriginResponse.status()).not.toBe(403);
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
