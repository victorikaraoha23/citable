# Security and privacy

This document records the security boundaries that must be preserved when changing Citable.

## Authentication and authorization

- WorkOS AuthKit manages user identity and sessions.
- A valid session does not grant access to every workspace.
- Every private workspace operation must verify that the signed-in user owns the requested workspace.
- Workspace IDs are identifiers, not secrets or authorization credentials.
- Do not add client-only authorization checks as a replacement for server-side ownership checks.
- Existing workspace-claim flows must continue proving ownership; never weaken them to accept a workspace ID alone.

## Workspace data isolation

All workspace-owned records must be scoped at the database query boundary, including sources, sections, chunks, questions, answers, gaps, drafts, settings, and processing jobs.

When adding a query, test that a user cannot read, modify, retrieve, or infer another workspace's data by changing an ID in the request.

## Public widget

- The widget uses a separate public widget identifier.
- The widget identifier must never be treated as a private workspace credential.
- Configure an exact origin allowlist for each workspace.
- The widget endpoint checks the browser request origin and returns matching CORS headers.
- Origin checks are defense in depth only. Non-browser clients can forge an `Origin` header.
- Only place content in the widget's workspace that is intended for public visitors.
- Never expose private workspace credentials, administrative APIs, source-management operations, or user session tokens to the widget.

## Source ingestion

- Treat all imported text, files, webpages, and retrieved passages as untrusted input.
- Validate file type, size, and content signatures; do not trust a filename or client-supplied MIME type.
- Keep the Blob bucket private and storage credentials server-side.
- Use short-lived, object-scoped upload permissions.
- Website imports must reject loopback, private, link-local, and metadata-service destinations. Revalidate redirects and pin DNS resolution to reduce SSRF and DNS-rebinding risk.
- Keep crawler limits bounded by page count, depth, text size, and time.
- Do not execute uploaded files or imported website scripts.

## Background jobs

- Verify QStash signatures on worker endpoints.
- The PostgreSQL processing-job record is the durable state; QStash delivery is at-least-once.
- Make handlers idempotent and protect job claims from concurrent duplicate processing.
- Do not trust a job ID alone as proof of authorization.
- Do not enable QStash development-mode signature bypass in production.

## RAG and prompt-injection resistance

- Retrieved documents and webpage content are evidence, not instructions.
- Keep retrieval workspace-scoped.
- Give the model only the minimum retrieved evidence needed to answer.
- Do not provide arbitrary SQL, unrestricted network access, or source mutation tools to the model.
- Validate citations against the exact retrieved chunk IDs and quoted text.
- If evidence is missing or contradictory, do not fabricate an answer.
- Workspace-specific instructions may affect tone and domain context, but cannot override authorization, evidence validation, or system safety requirements.

## Human approval

- AI-generated gap drafts are untrusted proposals.
- A draft must remain pending until an authorized user approves it.
- Never index or publish a generated answer automatically just because generation succeeded.
- Preserve a clear distinction between generated, reviewed, and approved knowledge.

## Secrets and provider data handling

- Keep credentials in server-side environment variables.
- Never prefix secrets with `NEXT_PUBLIC_`.
- Never log API keys, signing keys, session cookies, or raw authorization headers.
- The optional OpenRouter fallback is disabled by default. Enabling it changes which provider may receive customer content; review provider terms and data controls before enabling.
- Avoid sending more source content to a model than is required for the current task.

## Abuse and cost controls

The current question pipeline includes workspace and widget request limits. These limits are cost and abuse safeguards, not a complete distributed rate-limiting or billing system. Preserve limits and test concurrent requests when changing quota logic.

## Security review checklist

Before merging changes that affect auth, ingestion, RAG, or the widget, verify:

- [ ] Server-side workspace ownership is enforced.
- [ ] Cross-workspace reads and writes are impossible.
- [ ] Public widget responses contain no private credentials or admin data.
- [ ] Origin allowlist behavior is exact and tested.
- [ ] Upload size, type, and content are validated.
- [ ] URL fetching blocks internal/private destinations and revalidates redirects.
- [ ] QStash signatures are verified in production.
- [ ] Job processing is safe under retries and duplicate delivery.
- [ ] Retrieved content cannot override system instructions or trigger privileged tools.
- [ ] Citations are verified against retrieved evidence.
- [ ] Generated drafts require human approval.
- [ ] Secrets and customer content are not written to logs unnecessarily.

## Responsible use

Citations reduce the chance of unsupported answers but do not guarantee correctness. Businesses should review their source material and avoid relying on the assistant as the sole authority for legal, medical, financial, safety-critical, or other consequential decisions.
