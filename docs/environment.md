# Environment configuration

The root [`.env.example`](../.env.example) is the canonical variable-name template. This document explains how to configure it. Never commit real credentials.

## WorkOS

| Variable | Required use |
|---|---|
| `WORKOS_CLIENT_ID` | WorkOS application client ID. |
| `WORKOS_COOKIE_PASSWORD` | Strong random secret used to encrypt/sign session cookies; at least 32 characters. |
| `NEXT_PUBLIC_WORKOS_REDIRECT_URI` | Exact callback URL registered in WorkOS. |
| `NEXT_PUBLIC_APP_URL` | Canonical application origin. |
| `WORKOS_SIGN_OUT_REDIRECT_URI` | Exact post-logout URL registered in WorkOS. |
| `WORKOS_API_KEY` | Server-only API key where required by the active credential and verification flow. |

Generate a cookie secret with:

```bash
openssl rand -base64 32
```

Configure callback, sign-in, sign-out, and password-recovery URLs in WorkOS for each environment. Do not use broad redirect wildcards. See [WorkOS AuthKit setup](../docs-auth-setup.md).

## Database

- `DATABASE_URL` — PostgreSQL connection string.
- Production currently uses Neon PostgreSQL.
- Apply reviewed migrations explicitly and in order.
- Do not run `drizzle-kit push` against production as a substitute for a reviewed migration.
- Do not automatically migrate at application startup.

## AI Gateway

| Variable | Description |
|---|---|
| `AI_GATEWAY_API_KEY` | Local AI Gateway key when Vercel OIDC is not available. |
| `AI_GATEWAY_CHAT_MODEL` | Chat model; current template defaults to `google/gemini-2.5-flash-lite`. |
| `AI_GATEWAY_EMBEDDING_MODEL` | Embedding model; current template defaults to `google/gemini-embedding-001`. |

The embedding configuration is expected to produce 1,536-dimensional vectors to match the current database schema. Changing embedding models or dimensions for an already-indexed corpus requires a planned re-embedding and retrieval migration. Do not change this setting casually.

On Vercel, AI Gateway can use project OIDC when enabled. Locally, configure `AI_GATEWAY_API_KEY` or load the appropriate Vercel environment.

## Optional OpenRouter fallback

| Variable | Description |
|---|---|
| `OPENROUTER_FALLBACK_ENABLED` | Must be explicitly set to `true` to enable fallback. |
| `OPENROUTER_API_KEY` | Server-side OpenRouter credential. |
| `OPENROUTER_FALLBACK_CHAT_MODEL` | Fallback chat model. |
| `OPENROUTER_FALLBACK_VISION_MODEL` | Fallback vision model. |
| `OPENROUTER_FALLBACK_EMBEDDING_MODEL` | Fallback embedding model. |

Fallback is disabled by default. Enabling it sends relevant customer content to another provider, so review that provider's data-handling terms and model behavior first.

## Private file storage

- `UPSTASH_BLOB_TOKEN` — server-side token for the private `citable-sources` bucket.
- Keep the bucket private.
- Do not expose this token or permanent object URLs to the browser.
- Browser uploads should use the application's scoped, short-lived upload flow.

## QStash background processing

| Variable | Description |
|---|---|
| `QSTASH_TOKEN` | QStash publishing token. |
| `QSTASH_CURRENT_SIGNING_KEY` | Current request-signature verification key. |
| `QSTASH_NEXT_SIGNING_KEY` | Next verification key during signing-key rotation. |
| `APP_URL` | Canonical public origin used for worker callback URLs and signature verification. |
| `QSTASH_DEV` | Set to `1` only when using the local QStash development server. |

Production must use real QStash signature verification. Never enable development-mode verification in production.

## Local setup checklist

1. Copy `.env.example` to `.env.local`.
2. Configure WorkOS local callback and sign-out URLs.
3. Configure a development PostgreSQL database.
4. Configure AI Gateway access.
5. Configure Upstash Blob and QStash if testing async document or website ingestion.
6. Apply reviewed migrations to the development database.
7. Run `npm run dev`.
8. Verify sign-in, workspace ownership, source ingestion, retrieval, citations, and widget origin restrictions.

Use separate development and production credentials. Do not reuse production data for local testing unless it has been intentionally sanitized.
