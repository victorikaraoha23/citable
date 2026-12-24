# Citable knowledge architecture

## Current-state audit (2026-12-24)

The application is a single Next.js/TypeScript codebase with WorkOS AuthKit, Neon PostgreSQL, Drizzle, OpenRouter and Vercel deployment. It supports one-page public URL imports, selectable-text PDFs (4 MB / 100 pages), Markdown and pasted text. It chunks and embeds synchronously inside `POST /api/sources`, then commits the source and chunks atomically after embeddings succeed.

Current limitations:

- No original-file object storage; source rows store extracted text only.
- No DOCX, image, OCR, scanned PDF, sitemap or multi-page website crawling.
- No durable processing queue; ingestion is tied to a request and a 60-second function budget.
- No normalized section hierarchy or source-version history.
- Embeddings are JSON text and retrieval computes cosine similarity in application memory.
- No workspace-level agent instruction configuration or explicit tool boundary.
- The source UI exposes only URL, PDF, Markdown and pasted text.

## Target architecture

1. **Receive:** authenticate and authorize the workspace; validate type, size and URL; store original binary files in private Cloudflare R2; create a source record and processing job.
2. **Extract:** dispatch by type. Use Firecrawl for scoped website crawling; a document parser for PDF/DOCX; OCR and vision extraction for images and scanned PDFs. Treat extracted content as untrusted data.
3. **Normalize:** create ordered sections with headings, page ranges, canonical URLs, extraction metadata and content hashes.
4. **Index:** chunk by semantic/document boundaries; embed; store vectors in pgvector; keep source/page/URL provenance on every chunk.
5. **Answer:** retrieve workspace-scoped evidence; pass it to a typed Citable agent; validate every citation against retrieved chunks; record a gap when evidence is inadequate.
6. **Improve:** draft answers for human approval; only approved content re-enters the knowledge base.

## Decisions

- Keep Next.js, TypeScript, WorkOS, Neon and Drizzle. Do not introduce a separate Python service or LangChain/LangGraph for the first implementation.
- Use Cloudflare R2 for private originals; PostgreSQL stores metadata, normalized text, jobs and vectors.
- Use pgvector on Neon rather than operating a separate vector database.
- Use Firecrawl for web extraction, with workspace scope, page/depth limits, URL validation, deduplication and SSRF protections enforced by Citable.
- Use a durable queue (Inngest is the initial candidate) for retryable extraction and embedding jobs. Do not run large ingestion jobs in a request handler.
- Keep OpenRouter behind a provider adapter. Do not migrate the answer path to an agent framework until source ingestion and retrieval contracts are stable.
- The agent gets narrow application tools, not unrestricted SQL, network or source mutation access.

## Migration plan

- **Phase 1 (this change):** additive DB foundation for source object metadata, normalized sections, processing jobs, workspace agent configuration and a nullable pgvector column. Existing rows and JSON embeddings remain intact.
- **Phase 2:** configure R2; create authenticated upload initiation/completion; enqueue jobs; expose processing status and retry controls.
- **Phase 3:** add website crawling, DOCX, OCR/image and robust PDF extractors; normalize sections and preserve provenance.
- **Phase 4:** backfill existing JSON embeddings into pgvector, verify dimensions, add a vector index after measuring data size, and cut retrieval over behind tests.
- **Phase 5:** implement typed agent instructions/tools, evidence-only answers, citation validation and gap behavior.
- **Phase 6:** production QA including cross-tenant isolation, SSRF, malicious files, retries, duplicate imports, conflicting sources and unsupported questions.

## Operational constraints

- R2 buckets must be private. Use short-lived signed upload/download URLs; never expose bucket credentials to the browser.
- Enforce workspace ownership at every source, job, section, chunk and agent-config operation.
- Do not trust MIME type or filename; inspect file signatures and parse defensively.
- Website fetches must block loopback, private, link-local and metadata-service destinations on every redirect and pin DNS resolution to prevent rebinding.
- Set per-workspace crawl/file/page/byte quotas and idempotency keys before enabling bulk imports.
- Preserve source provenance and extraction confidence. A model-generated image description is not equivalent to verbatim source text.
- Never run schema migrations automatically at application startup. Apply reviewed migrations explicitly.

## Not included in Phase 1

No production environment variables, database migrations, bucket creation, provider changes or live data writes are performed by this additive schema/documentation change.
