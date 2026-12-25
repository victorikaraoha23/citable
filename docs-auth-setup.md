# WorkOS AuthKit setup for Citable

Citable uses WorkOS User Management through a first-party authentication UI. The official Next.js SDK still manages encrypted WorkOS sessions; credential registration, password sign-in, and email verification are handled by server-side WorkOS API calls.

## Environment variables

Set these in local development and every Vercel environment (Production, Preview, Development):

- `WORKOS_CLIENT_ID`: AuthKit application client ID from WorkOS.
- `WORKOS_COOKIE_PASSWORD`: cryptographically random secret, at least 32 characters. Generate with `openssl rand -base64 32`.
- `NEXT_PUBLIC_WORKOS_REDIRECT_URI`: exact callback URL, e.g. `http://localhost:3000/callback` locally and `https://citable-eosin.vercel.app/callback` in production.
- `NEXT_PUBLIC_APP_URL`: canonical app origin, e.g. `https://citable-eosin.vercel.app`.
- `WORKOS_SIGN_OUT_REDIRECT_URI`: registered sign-out URI, e.g. `https://citable-eosin.vercel.app/`.
- `WORKOS_API_KEY`: required server-side WorkOS API key. Custom sign-in and sign-up call the WorkOS User Management API directly; do not expose this key to the browser.

## WorkOS Dashboard

In the AuthKit application Redirects configuration, register:

- Redirect URI: `http://localhost:3000/callback`
- Initiate login URI: `http://localhost:3000/sign-in`
- Sign-out redirect URI: `http://localhost:3000/`

Add the production equivalents using `https://citable-eosin.vercel.app`. Add the Vercel preview callback and sign-out URLs only if preview deployments are intended to authenticate; prefer a stable preview domain rather than broad wildcard redirect patterns.

Enable Email + Password and email verification in the WorkOS User Management settings. Set the minimum password length to 10 characters to match the app's client and server validation. Keep the existing SSO configuration enabled: the Citable sign-in page exposes **Company SSO & other sign-in options**, which redirects to the WorkOS-hosted sign-in flow for enterprise SSO discovery and any social providers enabled for that environment. Citable's sign-up flow creates the account, sends a verification code, verifies it, then establishes the encrypted WorkOS session. The app now renders the email/password credential forms itself; the company SSO entry remains a WorkOS-hosted redirect; the hosted AuthKit sign-in and sign-up screens are no longer used for the normal user journey. In the WorkOS Dashboard, set the environment's password reset URL to `https://citable-eosin.vercel.app/forgot-password` (and the matching local URL for development). Citable's recovery form accepts the emailed reset token and submits it to WorkOS through the server. Enable WorkOS Radar bot/brute-force protections for this environment and move from Log to Enforce only after reviewing detections; custom UI flows do not inherit every hosted-page protection automatically. Keep the WorkOS cookie password identical across deployments that share a domain only when session sharing is intentionally required; otherwise use separate secrets.

## Existing workspace migration

Migration `drizzle/0003_workos_user_ownership.sql` adds nullable `workspace.user_id`. Existing workspaces remain inaccessible to new accounts until the signed-in user proves possession of the original workspace access key through **Claim existing workspace**. The first successful claim assigns the WorkOS user ID. Subsequent claims by that same user are idempotent; another account cannot claim an already-owned workspace.

Apply the migration before deploying the auth-enabled app. Do not drop the legacy `access_key_hash` column until every existing workspace has either been claimed or intentionally retired.


Workspaces created before workspace access-key hashes existed cannot be self-claimed through this flow because there is no secret proof of ownership. Do not weaken the claim check or allow a workspace-ID-only claim. Those rare records require a verified, controlled ownership assignment or recreation.
