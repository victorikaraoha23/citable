-- Citable knowledge-ingestion foundation.
-- Safe additive migration: preserve the existing JSON embedding column and
-- existing source rows while the application migrates to background ingestion.

CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE "source"
  ADD COLUMN IF NOT EXISTS "original_filename" text,
  ADD COLUMN IF NOT EXISTS "mime_type" text,
  ADD COLUMN IF NOT EXISTS "byte_size" bigint,
  ADD COLUMN IF NOT EXISTS "storage_key" text,
  ADD COLUMN IF NOT EXISTS "canonical_url" text,
  ADD COLUMN IF NOT EXISTS "content_hash" text,
  ADD COLUMN IF NOT EXISTS "extraction_metadata" jsonb,
  ADD COLUMN IF NOT EXISTS "processed_at" timestamptz,
  ADD COLUMN IF NOT EXISTS "error_code" text,
  ADD COLUMN IF NOT EXISTS "error_message" text;

-- New vector column is intentionally nullable. Existing JSON embeddings are
-- retained until a separately tested backfill and retrieval cutover.
ALTER TABLE "chunk" ADD COLUMN IF NOT EXISTS "embedding_vector" vector(1536);

CREATE INDEX IF NOT EXISTS "source_workspace_added_idx"
  ON "source" ("workspace_id", "added_at");
CREATE INDEX IF NOT EXISTS "source_workspace_hash_idx"
  ON "source" ("workspace_id", "content_hash");
CREATE INDEX IF NOT EXISTS "chunk_source_ordinal_idx"
  ON "chunk" ("source_id", "ordinal");

CREATE TABLE IF NOT EXISTS "source_section" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "source_id" uuid NOT NULL REFERENCES "source"("id") ON DELETE CASCADE,
  "ordinal" integer NOT NULL,
  "title" text,
  "heading_path" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "content" text NOT NULL,
  "page_start" integer,
  "page_end" integer,
  "url" text,
  "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "source_section_source_ordinal_idx"
  ON "source_section" ("source_id", "ordinal");

CREATE TABLE IF NOT EXISTS "processing_job" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "workspace_id" uuid NOT NULL REFERENCES "workspace"("id") ON DELETE CASCADE,
  "source_id" uuid NOT NULL REFERENCES "source"("id") ON DELETE CASCADE,
  "type" text NOT NULL DEFAULT 'ingest',
  "status" text NOT NULL DEFAULT 'queued',
  "attempt_count" integer NOT NULL DEFAULT 0,
  "max_attempts" integer NOT NULL DEFAULT 3,
  "available_at" timestamptz NOT NULL DEFAULT now(),
  "locked_at" timestamptz,
  "last_error" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "processing_job_queue_idx"
  ON "processing_job" ("status", "available_at");
CREATE INDEX IF NOT EXISTS "processing_job_source_idx"
  ON "processing_job" ("source_id", "created_at");

CREATE TABLE IF NOT EXISTS "agent_config" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "workspace_id" uuid NOT NULL REFERENCES "workspace"("id") ON DELETE CASCADE,
  "instructions" text NOT NULL DEFAULT '',
  "tone" text NOT NULL DEFAULT 'professional',
  "settings" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "agent_config_workspace_unique" UNIQUE ("workspace_id")
);
