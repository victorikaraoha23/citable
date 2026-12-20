-- Initial Citable schema. Keep in sync with src/lib/db/schema.ts.
CREATE TABLE IF NOT EXISTS "workspace" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" text NOT NULL,
  "access_key_hash" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "source" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "workspace_id" uuid NOT NULL REFERENCES "workspace"("id"),
  "title" text NOT NULL,
  "kind" text NOT NULL,
  "raw_text" text NOT NULL,
  "added_at" timestamptz NOT NULL DEFAULT now(),
  "status" text NOT NULL DEFAULT 'ready'
);

CREATE TABLE IF NOT EXISTS "chunk" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "source_id" uuid NOT NULL REFERENCES "source"("id"),
  "ordinal" integer NOT NULL,
  "text" text NOT NULL,
  "embedding" text,
  "anchor" text
);

CREATE TABLE IF NOT EXISTS "question" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "workspace_id" uuid NOT NULL REFERENCES "workspace"("id"),
  "text" text NOT NULL,
  "asked_at" timestamptz NOT NULL DEFAULT now(),
  "channel" text NOT NULL DEFAULT 'web'
);

CREATE TABLE IF NOT EXISTS "answer" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "question_id" uuid NOT NULL REFERENCES "question"("id"),
  "text" text NOT NULL,
  "confidence" integer NOT NULL,
  "citations" jsonb
);

CREATE TABLE IF NOT EXISTS "gap" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "question_id" uuid NOT NULL REFERENCES "question"("id"),
  "workspace_id" uuid NOT NULL REFERENCES "workspace"("id"),
  "reason" text NOT NULL,
  "status" text NOT NULL DEFAULT 'open',
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "draft" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "gap_id" uuid NOT NULL REFERENCES "gap"("id"),
  "text" text NOT NULL,
  "approved_at" timestamptz
);

CREATE TABLE IF NOT EXISTS "brief" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "workspace_id" uuid NOT NULL REFERENCES "workspace"("id"),
  "period_start" timestamptz NOT NULL,
  "period_end" timestamptz NOT NULL,
  "body_json" jsonb NOT NULL
);

CREATE INDEX IF NOT EXISTS "source_workspace_id_idx" ON "source" ("workspace_id");
CREATE INDEX IF NOT EXISTS "chunk_source_id_idx" ON "chunk" ("source_id");
CREATE INDEX IF NOT EXISTS "question_workspace_asked_idx" ON "question" ("workspace_id", "asked_at");
CREATE INDEX IF NOT EXISTS "gap_workspace_status_idx" ON "gap" ("workspace_id", "status");
CREATE INDEX IF NOT EXISTS "brief_workspace_period_idx" ON "brief" ("workspace_id", "period_start");
