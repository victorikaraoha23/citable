# WorkOS AuthKit setup for Citable

Citable uses WorkOS AuthKit hosted authentication with the official Next.js App Router SDK.

## Environment variables

Set these in local development and every Vercel environment (Production, Preview, Development):

- `WORKOS_CLIENT_ID`: AuthKit application client ID from WorkOS.
- `WORKOS_COOKIE_PASSWORD`: cryptographically random secret, at least 32 characters. Generate with `openssl rand -base64 32`.
- `NEXT_PUBLIC_WORKOS_REDIRECT_URI`: exact callback URL, e.g. `http://localhost:3000/callback` locally and `https://citable-eosin.vercel.app/callback` in production.
- `NEXT_PUBLIC_APP_URL`: canonical app origin, e.g. `https://citable-eosin.vercel.app`.
- `WORKOS_SIGN_OUT_REDIRECT_URI`: registered sign-out URI, e.g. `https://citable-eosin.vercel.app/`.
- `WORKOS_API_KEY`: optional for AuthKit's keyless PKCE public-client mode; add the environment API key if WorkOS management API operations are later needed.

## WorkOS Dashboard

In the AuthKit application Redirects configuration, register:

- Redirect URI: `http://localhost:3000/callback`
- Initiate login URI: `http://localhost:3000/sign-in`
- Sign-out redirect URI: `http://localhost:3000/`

Add the production equivalents using `https://citable-eosin.vercel.app`. Add the Vercel preview callback and sign-out URLs only if preview deployments are intended to authenticate; prefer a stable preview domain rather than broad wildcard redirect patterns.

Enable self-service sign-up and email verification in the AuthKit authentication settings. Configure password reset in the hosted AuthKit flow. Keep the WorkOS cookie password identical across deployments that share a domain only when session sharing is intentionally required; otherwise use separate secrets.

## Existing workspace migration

Migration `drizzle/0003_workos_user_ownership.sql` adds nullable `workspace.user_id`. Existing workspaces remain inaccessible to new accounts until the signed-in user proves possession of the original workspace access key through **Claim existing workspace**. The first successful claim assigns the WorkOS user ID. Subsequent claims by that same user are idempotent; another account cannot claim an already-owned workspace.

Apply the migration before deploying the auth-enabled app. Do not drop the legacy `access_key_hash` column until every existing workspace has either been claimed or intentionally retired.


Workspaces created before workspace access-key hashes existed cannot be self-claimed through this flow because there is no secret proof of ownership. Do not weaken the claim check or allow a workspace-ID-only claim. Those rare records require a verified, controlled ownership assignment or recreation.
