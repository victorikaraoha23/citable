import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const authState = process.env.PLAYWRIGHT_AUTH_STATE ? resolve(process.env.PLAYWRIGHT_AUTH_STATE) : undefined;
const hasAuthState = Boolean(authState && existsSync(authState));
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]] : "list",
  outputDir: "test-results",
  timeout: 30_000,
  expect: { timeout: 7_500 },
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    storageState: hasAuthState ? authState : { cookies: [], origins: [] },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.PLAYWRIGHT_BASE_URL ? undefined : {
    command: "npm run dev -- --hostname 127.0.0.1",
    url: `${baseURL}/api/health`,
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: process.env.DATABASE_URL || "postgresql://citable:citable@127.0.0.1:5432/citable_e2e",
      WORKOS_CLIENT_ID: process.env.WORKOS_CLIENT_ID || "client_e2e_test",
      WORKOS_COOKIE_PASSWORD: process.env.WORKOS_COOKIE_PASSWORD || "e2e-only-cookie-password-0123456789abcdef0123456789abcdef",
      NEXT_PUBLIC_WORKOS_REDIRECT_URI: process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI || `${baseURL}/callback`,
      NEXT_PUBLIC_APP_URL: baseURL,
      NODE_ENV: "development",
    },
  },
});
