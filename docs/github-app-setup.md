# GitHub App setup for Citable

Citable uses a GitHub App installation, not user personal access tokens. The initial integration is read-only.

## GitHub App settings

Create a dedicated GitHub App for Citable. Do not reuse an App belonging to another project.

- Homepage URL: the deployed Citable origin.
- Callback URL: https://YOUR_CITABLE_DOMAIN/api/integrations/github/callback.
- Setup URL: leave unset; Citable uses GitHub's standard installation URL and validates the signed state on callback.
- Webhook: not required for this installation-and-scan foundation. Add a webhook only when repository-change events are implemented.
- Repository permissions:
  - Contents: Read-only
  - Metadata: Read-only (required by GitHub)
- Do not grant Contents write, Administration, Pull requests, Actions, or Webhooks permissions.
- Account permissions: none.

Choose Only select repositories during installation where possible. Users can expand the installation's repository selection later in GitHub.

## Vercel environment variables

Set these in the Citable Vercel project for Production and Preview:

- GITHUB_APP_SLUG: the App's URL slug.
- GITHUB_APP_ID: numeric App ID from the App settings.
- GITHUB_APP_PRIVATE_KEY: the private key PEM generated for this App. Store it only as a Vercel encrypted environment variable.
- GITHUB_APP_STATE_SECRET: a cryptographically random secret of at least 32 bytes, unique to Citable.

For GITHUB_APP_PRIVATE_KEY, preserve the PEM header/footer and either use literal newlines or backslash-n sequences.

## Routes

- GET /api/integrations/github/install?workspaceId=... starts the authenticated installation flow.
- GET /api/integrations/github/callback validates the signed, short-lived state and stores the installation ID against the initiating workspace.
- GET /api/integrations/github/repositories?workspaceId=... lists repositories available to that installation.
- POST /api/integrations/github/repositories with a JSON body containing workspaceId and repositoryFullName selects a repository after rechecking that GitHub exposes it to the installation.

Installation access tokens are minted on demand and are never stored in the database. The database stores only the installation ID and account label. Repository contents are not fetched by these routes yet.
