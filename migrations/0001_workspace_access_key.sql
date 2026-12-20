-- Existing workspaces remain inaccessible until recreated through the dashboard.
-- New workspaces receive a random bearer key; only its SHA-256 hash is stored.
ALTER TABLE "workspace" ADD COLUMN IF NOT EXISTS "access_key_hash" text;
