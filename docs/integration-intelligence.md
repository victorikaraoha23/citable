# Integration Intelligence

## Product promise

Identify upstream third-party API changes that may affect code in a connected repository, show the exact code references and source evidence, and recommend safe verification steps.

## MVP boundary

- GitHub repository connection with least-privilege read access.
- TypeScript and JavaScript static analysis.
- Initial provider support: Stripe and GitHub.
- Monitor official provider changelogs and machine-readable API specifications where available.
- Persist immutable change events and repository usage references.
- Produce evidence-backed impact findings; confidence must be explicit.
- Suggestions and test plans only. No automatic commits or merges.

## Analysis model

1. Ingest provider docs/changelogs into the existing source/section/chunk pipeline.
2. Persist provider and change metadata in structured relational tables.
3. Analyze repository source using the TypeScript compiler API without executing customer code.
4. Persist exact references with file path, line range, commit SHA and content hash.
5. Retrieve relevant provider documentation with hybrid exact/semantic search.
6. Compare change semantics with discovered usage. Emit a finding only when evidence supports it; otherwise record an unresolved/unknown result.

## Reliability constraints

- Vector similarity is supporting context, never proof that code uses an API.
- Static analysis cannot resolve all dynamic URLs, reflection, generated clients or runtime behavior.
- Findings must distinguish confirmed reference matches from inferred behavioral risk.
- Preserve source URL, provider snapshot/version and repository commit for reproducibility.
- GitHub access should be read-only for the MVP. Never request repository write permission until a separately approved PR workflow exists.
- Webhook and scheduled ingestion must be idempotent and retryable.
- Do not execute repository code or package lifecycle scripts as part of analysis.

## Initial provider catalog

- Stripe: official API docs and changelog.
- GitHub: REST API docs and changelog.

## Data ownership

Every connected repository belongs to one Citable workspace. API provider metadata is global; customer repository references and impact findings are workspace-owned through their repository relationship. Provider change evidence is shared provider knowledge, with source records linked into the workspace's existing RAG pipeline where appropriate.
