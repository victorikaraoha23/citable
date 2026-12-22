# Citable browser tests

The browser suite uses Chromium and runs against a local Next.js server by default. Tests never target the production URL unless `PLAYWRIGHT_BASE_URL` is explicitly supplied.

## Install and run

```bash
npm ci
npx playwright install chromium
npm run test:e2e
```

The unauthenticated suite always runs. Account/workspace workflows require a real WorkOS session because the app uses AuthKit's encrypted, verified session cookie; tests do not forge sessions or add a test-only authentication bypass.

## Create a local WorkOS test session

1. Use the WorkOS **Staging** AuthKit environment and add `http://127.0.0.1:3000/callback` as a staging redirect URI.
2. Start the app with the staging `WORKOS_CLIENT_ID`, a unique `WORKOS_COOKIE_PASSWORD` (at least 32 characters), and `NEXT_PUBLIC_WORKOS_REDIRECT_URI=http://127.0.0.1:3000/callback`.
3. Sign in using a dedicated test account. Do not use a production customer account.
4. Save the browser session with Playwright's code generator:

```bash
mkdir -p playwright/.auth
npx playwright codegen --save-storage=playwright/.auth/user.json http://127.0.0.1:3000/sign-in
```

Complete the WorkOS sign-in flow in the opened browser, then close it. Run the authenticated tests with the same staging client ID and cookie password:

```bash
PLAYWRIGHT_AUTH_STATE=playwright/.auth/user.json npm run test:e2e
```

For the two-account identity-separation check, capture a second independent staging account session as `playwright/.auth/user-second.json` and run with `PLAYWRIGHT_AUTH_STATE_SECOND=playwright/.auth/user-second.json`.

```bash
PLAYWRIGHT_AUTH_STATE=playwright/.auth/user.json PLAYWRIGHT_AUTH_STATE_SECOND=playwright/.auth/user-second.json npm run test:e2e
```

The state file contains a live session cookie. Keep it out of Git, logs, issue trackers, and chat. `.auth` is ignored by Git.

For CI, store the base64-encoded first state as `PLAYWRIGHT_AUTH_STATE_B64`, the second as `PLAYWRIGHT_AUTH_STATE_SECOND_B64`, and the matching **staging-only** `PLAYWRIGHT_WORKOS_CLIENT_ID` and `PLAYWRIGHT_WORKOS_COOKIE_PASSWORD` as repository secrets. The workflow decodes states only into the ephemeral runner. Without these secrets, authenticated specs are explicitly skipped; the unauthenticated security and public-route suite still runs. Never use production WorkOS credentials or a production browser session for this suite.

## Test boundaries

- UI workflow specs mock the app API at the browser boundary so they are deterministic and do not mutate a shared database or spend LLM credits.
- Anonymous API tests call the real Next.js routes and assert that protected workspace data is rejected.
- The AuthKit redirect tests exercise the actual sign-in/sign-up route handlers.
- Live account isolation, real ingestion/embedding, and real model-answer integration need a dedicated disposable Postgres database plus dedicated WorkOS test users and provider credentials. They must not use production data or production credentials.


<!-- Authenticated storage states are captured only from dedicated WorkOS staging accounts. -->
