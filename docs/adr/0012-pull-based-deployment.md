# 0012. CI builds images and the VPS only pulls them

- Status: Accepted

## Decision

- **Images are built in CI, not on the server.**
  - A push to `monorepo` builds the images in CI and pushes them to GHCR.
  - The Hostinger VPS then pulls and restarts them.
- **To roll back**, run the deploy workflow manually with an older commit SHA as `image_tag`.
- **`GITHUB_TOKEN` permissions are scoped per job.**
  - The build job is the only job with `packages: write`.
  - The deploy job's token is read-only, because it is handed to the VPS. Never grant it
    `packages: write`.
  - The GHCR packages stay private. The server logs in with the job token before it pulls.
- **Migrations run before the new containers start** (see [0002](0002-database-migrations.md)).
  - A one-off `api migrate` container runs with `set -e`, so a failed migration aborts the
    deploy and the old containers keep serving.
  - Compose starts the `db` dependency and waits for its health check.
- **Compose has both `image:` and `build:`.**
  - `docker-compose.yml` names registry images for the pull-based deploy.
  - Local development still uses `docker compose up -d --build`.
- **The frontend image build context is the repo root**, because the Caddy config lives at
  `backend/Caddyfile`.
- **The VPS checkout must be able to `git fetch`** this private repo. The existing read-only
  deploy key covers this.

## Required repository secrets

| Secret | Value |
|--------|-------|
| `HOSTINGER_HOST` | VPS hostname or IP |
| `HOSTINGER_PORT` | SSH port |
| `HOSTINGER_USER` | SSH user |
| `HOSTINGER_SSH_KEY` | Private key; the public half goes in `~/.ssh/authorized_keys` on the VPS |
| `HOSTINGER_PROJECT_DIR` | Absolute path of the checkout on the VPS |

## Former comment locations

- `.github/workflows/deploy.yml`
- `docker-compose.yml`
- `frontend/Dockerfile`
