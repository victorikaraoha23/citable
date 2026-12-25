-- Integration Intelligence domain model.
-- Additive only: existing Citable workspaces, sources, chunks and auth remain intact.
CREATE TABLE IF NOT EXISTS connected_repository (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspace(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'github',
  repository_full_name text NOT NULL,
  installation_id text,
  default_branch text NOT NULL DEFAULT 'main',
  last_analyzed_sha text,
  status text NOT NULL DEFAULT 'connected',
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS connected_repository_workspace_repo_unique
  ON connected_repository(workspace_id, repository_full_name);
CREATE INDEX IF NOT EXISTS connected_repository_workspace_idx
  ON connected_repository(workspace_id, created_at);

CREATE TABLE IF NOT EXISTS api_provider (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  documentation_url text NOT NULL,
  changelog_url text,
  openapi_url text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS api_change (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES api_provider(id) ON DELETE CASCADE,
  external_id text NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  change_type text NOT NULL,
  source_url text NOT NULL,
  before_state jsonb,
  after_state jsonb,
  detected_at timestamptz NOT NULL DEFAULT now(),
  effective_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS api_change_provider_external_unique
  ON api_change(provider_id, external_id);
CREATE INDEX IF NOT EXISTS api_change_provider_detected_idx
  ON api_change(provider_id, detected_at);

CREATE TABLE IF NOT EXISTS integration_reference (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid NOT NULL REFERENCES connected_repository(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES api_provider(id) ON DELETE CASCADE,
  reference_type text NOT NULL,
  identifier text NOT NULL,
  file_path text NOT NULL,
  start_line integer NOT NULL,
  end_line integer NOT NULL,
  symbol text,
  commit_sha text NOT NULL,
  code_hash text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS integration_reference_repo_provider_idx
  ON integration_reference(repository_id, provider_id);
CREATE INDEX IF NOT EXISTS integration_reference_repo_commit_idx
  ON integration_reference(repository_id, commit_sha);

CREATE TABLE IF NOT EXISTS impact_finding (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid NOT NULL REFERENCES connected_repository(id) ON DELETE CASCADE,
  change_id uuid NOT NULL REFERENCES api_change(id) ON DELETE CASCADE,
  severity text NOT NULL DEFAULT 'unknown',
  confidence integer NOT NULL DEFAULT 0 CHECK (confidence BETWEEN 0 AND 100),
  status text NOT NULL DEFAULT 'open',
  summary text NOT NULL,
  affected_references jsonb NOT NULL DEFAULT '[]'::jsonb,
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  recommendation text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS impact_finding_repo_status_idx
  ON impact_finding(repository_id, status, created_at);
CREATE INDEX IF NOT EXISTS impact_finding_change_idx
  ON impact_finding(change_id);
