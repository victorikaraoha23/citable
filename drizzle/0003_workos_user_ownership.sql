-- WorkOS identity ownership. Existing workspaces remain unclaimed until
-- their current access key is presented by an authenticated account owner.
ALTER TABLE workspace ADD COLUMN IF NOT EXISTS user_id text;
CREATE INDEX IF NOT EXISTS workspace_user_id_idx ON workspace(user_id);
