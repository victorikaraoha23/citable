import { existsSync } from "node:fs";
import { resolve } from "node:path";

const state = process.env.PLAYWRIGHT_AUTH_STATE;
if (!state || !existsSync(resolve(state))) {
  console.error("Authenticated Playwright tests require PLAYWRIGHT_AUTH_STATE pointing to a real WorkOS staging browser storage-state file.");
  process.exit(1);
}
