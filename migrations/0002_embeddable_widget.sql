ALTER TABLE "workspace" ADD COLUMN IF NOT EXISTS "widget_key" text;
ALTER TABLE "workspace" ADD COLUMN IF NOT EXISTS "widget_allowed_origins" jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE UNIQUE INDEX IF NOT EXISTS "workspace_widget_key_unique" ON "workspace" ("widget_key") WHERE "widget_key" IS NOT NULL;
