-- Store GitHub App installations per workspace. Installation tokens are never persisted.
CREATE TABLE IF NOT EXISTS github_installation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL UNIQUE REFERENCES workspace(id) ON DELETE CASCADE,
  installation_id text NOT NULL UNIQUE,
  account_login text NOT NULL,
  account_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
