# Citable

**An AI-powered knowledge base and website support assistant that answers from your content, cites its sources, and shows you what it cannot answer.**

Citable helps a business turn its existing documentation into a support experience for its website. Add help articles, policies, product information, FAQs, documents, or website pages. Citable indexes that material, retrieves relevant evidence when a visitor asks a question, and returns an answer with source citations.

When the available knowledge does not support a reliable answer, Citable avoids inventing details and records the unanswered question as a knowledge gap. The team can review the gap, prepare a response, and approve it before it becomes part of the knowledge base.

**Product:** [Citable](https://citable-eosin.vercel.app/)  
**Repository:** [victorikaraoha23/citable](https://github.com/victorikaraoha23/citable)

---

## Why Citable

A chatbot is only useful when its answers are grounded in information the business has actually provided.

Citable is built around three principles:

1. **Evidence before answers.** Retrieve relevant knowledge and validate citations instead of relying on the model's general knowledge.
2. **Be honest about missing information.** If the knowledge base does not support an answer, say so and record the gap.
3. **Improve the knowledge base deliberately.** Turn unanswered questions into reviewable drafts. A human approves content before it is added to the knowledge base.

The goal is not to generate more chatbot conversations. It is to make business information easier to access while giving the business a clear view of what its support content is missing.

## Features

- **Workspace knowledge base** — keep each website's content and chatbot configuration in its own workspace.
- **Website imports** — import a public website and crawl same-origin pages within configured limits.
- **Document and text ingestion** — index supported documents, Markdown, and pasted text.
- **Retrieval-augmented answers** — embed questions, retrieve relevant workspace content, and generate evidence-grounded responses.
- **Source citations** — return citations tied to retrieved source passages and their available page or document anchors.
- **Knowledge-gap detection** — record questions that cannot be answered confidently from the available evidence.
- **Suggested answers** — generate draft responses for eligible gaps; drafts remain pending review.
- **Human approval** — approved knowledge can be promoted into the workspace's source material.
- **Embeddable website chat** — expose a public widget identifier separately from private workspace access and restrict browser origins with an allowlist.
- **Workspace-specific agent settings** — configure instructions and response tone without overriding evidence, security, or authorization rules.
- **Usage safeguards** — enforce per-workspace and widget request limits.

Feature availability and supported import formats are determined by the current implementation. See [known limitations](#known-limitations).

## How it works

```text
Business content
      |
      v
Import and validation
      |
      v
Parse / crawl / extract
      |
      v
Normalize into sections and chunks
      |
      v
Generate embeddings and store provenance
      |
      v
Visitor asks a question
      |
      v
Embed question and retrieve relevant workspace chunks
      |
      v
Generate answer from retrieved evidence
      |
      +---- Verified evidence --> Answer with citations
      |
      +---- Insufficient evidence --> Safe response + knowledge gap
                                              |
                                              v
                                      Suggested draft
                                              |
                                              v
                                      Human review / approval
                                              |
                                              v
                                      Knowledge base update
```

Retrieval is scoped to the active workspace. The model does not receive arbitrary database access, unrestricted network access, or tools that can modify source content.

## Core concepts

| Concept | Meaning |
|---|---|
| Workspace | An isolated business/site knowledge space and its configuration. |
| Source | Imported website content, document, Markdown, text, or approved knowledge. |
| Section | A structured part of an ingested source, retaining useful provenance such as headings or page URLs. |
| Chunk | A bounded passage embedded for retrieval and linked to its source. |
| Question | A visitor or dashboard question associated with a workspace. |
| Answer | The generated response, confidence assessment, and validated citations. |
| Knowledge gap | A question for which the current knowledge does not support a reliable answer. |
| Draft | A suggested response for a gap that has not yet been approved. |

## Architecture

Citable is a single Next.js application. It does not require a separately deployed Python API or agent service.

| Layer | Technology / responsibility |
|---|---|
| Web application | Next.js App Router, React, TypeScript |
| Authentication | WorkOS AuthKit and server-managed sessions |
| Database | Neon PostgreSQL |
| ORM and schema | Drizzle ORM |
| Vector storage | PostgreSQL with pgvector-compatible columns |
| File storage | Private Upstash Blob bucket |
| Background processing | Upstash QStash and durable PostgreSQL processing-job records |
| AI orchestration | Vercel AI Gateway and the OpenAI SDK |
| Chat model | Configurable; default `google/gemini-2.5-flash-lite` |
| Embeddings | Configurable; default `google/gemini-embedding-001`, 1,536 dimensions |
| Testing | Vitest and Playwright |
| Hosting | Vercel |

See [knowledge architecture](docs/knowledge-architecture.md) for ingestion, retrieval, provider, and reliability decisions.

## Getting started

### Requirements

- Node.js **22.23.4 or later** (see `package.json`)
- npm
- A PostgreSQL database; Neon is the deployed database provider
- A WorkOS User Management / AuthKit application
- Vercel AI Gateway access, or a local AI Gateway API key
- Upstash Blob and QStash credentials for the asynchronous ingestion paths

### 1. Clone the repository

```bash
git clone https://github.com/victorikaraoha23/citable.git
cd citable
npm ci
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in the values for your local services. The complete variable list and purpose are documented in [Environment configuration](docs/environment.md).

At minimum, configure:

- WorkOS client ID, cookie password, callback URL, and application URLs.
- `DATABASE_URL`.
- AI Gateway access for chat and embeddings.
- Upstash Blob and QStash credentials when using asynchronous file or website ingestion.

Never commit `.env.local`, production secrets, private keys, or service tokens.

### 3. Prepare the database

Generate migrations when the schema changes:

```bash
npm run db:generate
```

Apply reviewed migrations to your development database using the project's migration workflow. Do not use an unreviewed schema push against production. Never run production migrations automatically at application startup.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Validate changes

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

For browser-based end-to-end tests:

```bash
npm run test:e2e
```

Authenticated E2E tests may require the Playwright authentication state expected by the test setup.

## Environment variables

The canonical template is [`.env.example`](.env.example). Do not assume every variable is required in every environment.

| Variable | Purpose |
|---|---|
| `WORKOS_CLIENT_ID` | WorkOS application client ID. |
| `WORKOS_COOKIE_PASSWORD` | Secret used to protect WorkOS session cookies; use a strong random value of at least 32 characters. |
| `NEXT_PUBLIC_WORKOS_REDIRECT_URI` | WorkOS callback URL for the current environment. |
| `NEXT_PUBLIC_APP_URL` | Public application origin used by the frontend and authentication configuration. |
| `WORKOS_SIGN_OUT_REDIRECT_URI` | Registered post-logout destination. |
| `WORKOS_API_KEY` | Server-side WorkOS API key where required by the configured authentication flow. Never expose it to the browser. |
| `DATABASE_URL` | PostgreSQL connection string. |
| `AI_GATEWAY_API_KEY` | Local AI Gateway credential when Vercel OIDC is not available. |
| `AI_GATEWAY_CHAT_MODEL` | Chat model identifier. |
| `AI_GATEWAY_EMBEDDING_MODEL` | Embedding model identifier. |
| `OPENROUTER_FALLBACK_ENABLED` | Enables the optional fallback provider when explicitly set to `true`. |
| `OPENROUTER_API_KEY` | Server-side key for the optional fallback provider. |
| `OPENROUTER_FALLBACK_CHAT_MODEL` | Optional fallback chat model. |
| `OPENROUTER_FALLBACK_VISION_MODEL` | Optional fallback vision model. |
| `OPENROUTER_FALLBACK_EMBEDDING_MODEL` | Optional fallback embedding model. |
| `UPSTASH_BLOB_TOKEN` | Server-side token for the private source-file bucket. |
| `QSTASH_TOKEN` | QStash publishing token. |
| `QSTASH_CURRENT_SIGNING_KEY` | Current QStash request-signing verification key. |
| `QSTASH_NEXT_SIGNING_KEY` | Next QStash request-signing verification key during key rotation. |
| `APP_URL` | Canonical origin used to construct and verify background-worker requests. |
| `QSTASH_DEV` | Enables QStash development mode when set to `1` for local development only. |

See [WorkOS setup](docs-auth-setup.md) and [Environment configuration](docs/environment.md) for detailed setup notes.

## Deployment

The production application is hosted on Vercel:

- **Production:** [https://citable-eosin.vercel.app](https://citable-eosin.vercel.app)
- **Git branch:** `main`

For a new deployment:

1. Connect the repository to a Vercel project.
2. Configure the environment variables for the intended environment.
3. Provision PostgreSQL, private Blob storage, and QStash.
4. Configure WorkOS redirect and sign-out URLs for the deployment domain.
5. Apply reviewed database migrations before deploying code that depends on them.
6. Verify authentication, source ingestion, worker delivery, retrieval, citations, and the public widget.

Do not copy production secrets into Preview or Development environments unless that sharing is intentional. Prefer isolated development resources.

## Security model

- WorkOS sessions identify the signed-in user; server-side authorization checks workspace ownership for private operations.
- Workspace data, sources, chunks, retrieval, and configuration must remain workspace-scoped.
- The public widget uses a separate public identifier and configured origin allowlist. It never receives the private workspace credentials.
- Browser origin restrictions are not a replacement for authentication: non-browser clients can forge an `Origin` header. The widget must only expose content intended for public visitors.
- Uploaded files are stored in a private bucket. Browser uploads use scoped, short-lived signed upload permissions; storage credentials remain server-side.
- Background ingestion requests are authenticated using QStash signatures. Processing jobs are durable and designed for retryable, at-least-once delivery.
- Imported documents and retrieved passages are untrusted data, not instructions to the model.
- Citations are checked against retrieved evidence before being returned.
- Draft answers require human approval before becoming trusted knowledge.
- Secrets must not be logged, committed, or exposed through client-side environment variables.

Read [Security and privacy](docs/security.md) before changing authentication, ingestion, widget access, or data handling.

## Known limitations

- Citable is designed for a workspace-owned website knowledge base; it is not a general-purpose autonomous agent.
- The website crawler is same-origin and bounded. It does not execute client-side JavaScript, so browser-rendered pages may be incomplete.
- OCR is available for supported image imports, but scanned-PDF OCR is not supported by the documented extraction pipeline.
- Table-heavy or complex documents may not extract perfectly; always review imported content.
- Retrieval and embedding storage are evolving. The schema retains a legacy embedding representation alongside a pgvector-compatible column; do not assume all retrieval paths use a vector index.
- The public widget's origin allowlist is defense in depth, not strong client authentication.
- Usage limits are abuse and cost safeguards, not a billing system.
- Workspace team roles and multi-user collaboration are not documented as implemented.
- Payment processing and subscription enforcement are not part of the current documented product.
- Model output can still be incorrect. Citations and gap handling reduce risk but do not replace human review for consequential information.

## Project status

Citable is an actively developed website knowledge-base and support assistant. The product direction is the original RAG-powered website support experience. Experimental repository-monitoring and API-change analysis work is not part of the current product.

## Documentation

- [Product overview](docs/product-overview.md)
- [Knowledge architecture](docs/knowledge-architecture.md)
- [Environment configuration](docs/environment.md)
- [Security and privacy](docs/security.md)
- [WorkOS AuthKit setup](docs-auth-setup.md)

## License

This repository is currently marked **private / internal use**. No open-source license is granted unless a license file is added.
