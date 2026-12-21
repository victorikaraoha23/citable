# Citable

Self-improving support chatbot with citations. Add your company's docs — help center, FAQ, handbook, README, support macros — and Citable turns them into a chat experience that answers questions with citations back to the exact source. Every time it can't answer confidently, it logs the gap, drafts a suggested answer, and puts it in a weekly gap brief for you to approve. Approved answers go back into the knowledge base, so the bot gets smarter over time. The embeddable website widget is available with an origin allowlist and a separate public widget identifier.

## The wedge

Most chatbots answer badly and silently. Citable tells you exactly what it doesn't know, drafts the fix, and waits for approval. The gap brief is the product.

## Core concepts

- **Source** — a document or public webpage the bot can draw from (Markdown, selectable PDF text, a public URL, or draft text).
- **Chunk** — a slice of a source with an embedding and a citation anchor.
- **Question** — anything asked to the bot, with its answer, citations, and confidence.
- **Gap** — a question the bot couldn't answer confidently.
- **Draft** — a model-written suggested answer for a gap, awaiting review.
- **Brief** — weekly summary of gaps, closures, and new docs.

## Architecture

```
Web app (Next.js 14 App Router)
  ├── Workspace setup (account-owned workspace)
  ├── Source library (add Markdown / PDF / public webpage URL / draft text)
  ├── Chat panel (ask a question, see answer + citations)
  ├── Gaps feed + draft editor
  ├── Weekly brief
  └── Website chat settings + embeddable widget
        │
        ▼
API layer (Next.js route handlers)
  ├── POST /api/workspaces (create workspace)
  ├── POST /api/sources   (ingest Markdown, PDF, public URL, or draft text)
  ├── GET  /api/sources   (list source metadata)
  ├── POST /api/ask       (retrieval + LLM answer + gap logging)
  ├── GET  /api/gaps      (open gaps with drafts)
  ├── POST /api/drafts/approve (promote draft to source)
  ├── GET  /api/brief     (weekly gap brief)
  ├── GET  /api/health    (liveness)
  ├── GET  /api/ready     (readiness)
  ├── GET/POST /api/widget/config (private widget settings)
  └── POST /api/widget/:key/ask (public, origin-restricted chat)
        │
        ▼
Core pipeline
  ingest:  source ─► parse ─► chunk ─► embed ─► DB
  ask:     question ─► embed ─► retrieve top-K ─► answer w/ citations ─► confidence ─► gap if low
  close:   gap ─► draft answer ─► user approves ─► becomes new source chunk
```

## Technology stack

- **Framework:** Next.js 14 (App Router), React 18
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL (Neon serverless compatible) via Drizzle ORM
- **Access control:** WorkOS AuthKit sessions authenticate users; each workspace is authorized against its owning WorkOS user ID. Existing workspaces can be claimed by proving possession of the legacy workspace key.
- **LLM/Embeddings:** OpenRouter (google/gemini-2.0-flash-001, text-embedding-3-small)
- **Testing:** Vitest
- **Linting:** ESLint + TypeScript strict
- **Deployment:** Vercel-ready

## Prerequisites

- Node.js 20+
- PostgreSQL database (Neon recommended)
- OpenRouter API key

## Setup

### 1. Clone and install

```bash
git clone https://github.com/victorikaraoha23/citable.git
cd citable
npm ci
```

### 2. Configure environment

```bash
cp .env.example .env.local
# Edit .env.local with your values
```

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `OPENROUTER_API_KEY` | OpenRouter API key for LLM and embeddings | Yes |
| `LOG_LEVEL` | Logging level: debug, info, warn, error (default: info) | No |
| `NEXT_PUBLIC_APP_URL` | Application URL for callbacks | No |

### 3. Set up the database

```bash
npm run db:generate
npm run db:push
```

For an existing database, apply the numbered SQL migrations in order using your PostgreSQL migration runner before deploying. Migration `0003_workos_user_ownership.sql` adds account ownership. Existing workspaces remain intact and unclaimed until the signed-in owner enters the original workspace ID and access key in the claim flow. New workspaces are created directly under the signed-in WorkOS user. See `docs-auth-setup.md` for AuthKit configuration.

### 4. Run locally

```bash
npm run dev
```

Open http://localhost:3000

## Available scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run test` | Run Vitest unit tests |
| `npm run typecheck` | Run TypeScript type check |
| `npm run db:generate` | Generate Drizzle migrations |
| `npm run db:push` | Push schema to database |

## CI

GitHub Actions runs on every push to `main`:

1. `npm ci` — install dependencies
2. `npm run typecheck` — TypeScript strict check
3. `npm run lint` — ESLint
4. `npm run test` — Vitest unit tests
5. `npm run build` — Next.js production build

All checks must pass. CI failures are surfaced via GitHub Actions logs.

## Deployment

Citable is ready for Vercel deployment. Connect your GitHub repository to Vercel and configure the environment variables in the Vercel dashboard.

No `vercel.json` is required — Next.js is auto-detected.

You must provision a Neon Postgres database and set `DATABASE_URL` and `OPENROUTER_API_KEY` in your Vercel project settings.

## Known limitations

- No vector database — retrieval uses brute-force cosine similarity over all chunks (limited to 5,000 chunks per query). Suitable for small-to-medium knowledge bases.
- PDF uploads are limited to 4 MB and 100 pages; parsing extracts selectable text only (no OCR, images, or reliable table extraction).
- URL import fetches one public HTTP/HTTPS page at a time; it does not crawl a whole site, follow private-network addresses, or import unsupported binary content.
- Workspace membership and team roles are not implemented yet. Workspaces currently have one WorkOS account owner; the public website widget remains intentionally unauthenticated and relies on its public widget key plus origin allowlist.
- No Stripe billing integration — pricing page is configured but payment processing is not implemented.
- UI component tests require jsdom setup (not yet configured).
- No e2e tests configured.

## Security

- Every workspace-scoped API requires a 256-bit random bearer key in the `x-workspace-key` header. Only its SHA-256 digest is stored in PostgreSQL; the raw key is returned once at workspace creation and kept in browser local storage.
- Workspace IDs alone no longer grant access. Existing workspaces without a key are denied access and must be recreated; their database records are left intact.
- Dashboard chat is limited to 100 questions per workspace per UTC day. The public website widget has an additional 50-question daily cap and shares the workspace-wide 100-question ceiling. These are usage guards, not billing controls or distributed IP rate limits.
- This is not full account authentication: workspace keys are browser-held bearer credentials and can be exposed by an XSS vulnerability or a compromised device. Do not upload highly sensitive or regulated data until account authentication, recovery, and stronger operational controls are implemented.
- The public widget uses a separate random public identifier and exact-origin allowlist; it never receives the private workspace key. Origin checks are defense in depth, not authentication, because non-browser clients can forge the `Origin` header. Public answers are therefore limited to the workspace knowledge intended for website visitors.
- API keys are validated at boot via `validateBootEnv()`.
- Environment variables are never logged.
- Error responses use a consistent envelope: `{ error: { code, message } }`.
- No hardcoded secrets in source code.

## Project status

CI runs type checking, lint, unit tests, and a production build on every push.

## License

Private — internal use.
