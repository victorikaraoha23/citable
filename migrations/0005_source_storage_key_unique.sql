-- Make direct-upload completion idempotent: a retry for the same storage key
-- must resolve to the existing source instead of creating duplicate jobs.
CREATE UNIQUE INDEX IF NOT EXISTS "source_storage_key_unique"
  ON "source" ("storage_key");
