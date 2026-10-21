---
type: "Reference"
title: "Deployment and configuration"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-7efcd0c5aa99052c968fcbbc
    resource: repo://backend/Caddyfile
  - id: openwiki-source-5d1b0868d855fd62d536acea
    resource: repo://backend/cmd/api/main.go
  - id: openwiki-source-600e7dce49b27b22f5486b40
    resource: repo://backend/Dockerfile
  - id: openwiki-source-b0d76073445e42467435998b
    resource: repo://backend/internal/config/config.go
  - id: openwiki-source-ab96a50b68625a53c14d5cea
    resource: repo://backend/router/router.go
  - id: openwiki-source-b79fbbd921df689b4bbdc82f
    resource: repo://docker-compose.yml
  - id: openwiki-source-cc3f1d0259a2efebbe62cecf
    resource: repo://frontend/Dockerfile
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The configuration file

`backend/internal/config/config.go` reads the environment. The loader calls
`godotenv` first, so a local `.env` file is read automatically. A missing file
is only a warning.

Every value comes from an environment variable through one helper. The helper
returns the variable when it is set and non-empty, and it returns the default
otherwise.

## The variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | none | The PostgreSQL connection string. |
| `JWT_SECRET` | none | The signing secret for the access tokens. |
| `JWT_EXPIRATION_MINUTES` | 15 | The access token lifetime. |
| `REFRESH_TOKEN_EXPIRATION_DAYS` | 7 | The refresh token lifetime. |
| `FRONTEND_URL` | `http://localhost:5173` | The frontend origin and the base of the links in the emails. |
| `PORT` | 8080 | The port the API listens on. |
| `SECURE_COOKIES` | `false` | The Secure flag on the auth cookies. |
| `RESET_TOKEN_EXPIRATION_MINUTES` | 60 | The password reset token lifetime. |
| `FEE_REMAINDER` | 10000 | The starting fee balance in cents. |
| `EMAIL_API_KEY` | none | The Resend API key. |
| `SUPPORT_EMAIL` | `support@fcabl.com` | The recipient of the payment failure alert. |
| `GOOGLE_CLIENT_ID` | none | The Google OAuth client id. |
| `GOOGLE_CLIENT_SECRET` | none | The Google OAuth client secret. |
| `GOOGLE_REDIRECT_URL` | `http://localhost:8080/api/auth/google/callback` | The Google OAuth callback. |
| `STRIPE_SECRET_KEY` | none | The Stripe API key. |
| `STRIPE_WEBHOOK_SECRET` | none | The secret that verifies the webhook signature. |
| `STRIPE_CHECKOUT_SUCCESS_URL` | `{FRONTEND_URL}/payment/success` | The Stripe return URL for a completed payment. |
| `STRIPE_CHECKOUT_CANCEL_URL` | `{FRONTEND_URL}/payment/cancel` | The Stripe return URL for a cancelled payment. |
| `STRIPE_CURRENCY` | `usd` | The currency of the checkout session. |

The four numeric variables with a default are parsed as integers, and a value
that is not a number makes the loader fail.

Five variables have no default. The startup path in
`backend/cmd/api/main.go` stops the process when the database URL, the JWT
secret, the email API key, the Stripe secret key, or the Stripe webhook secret
is empty. A deployment with a missing secret fails loudly instead of serving
broken requests.

## The secure cookies switch

`SECURE_COOKIES` controls the Secure flag on the auth cookies. It is true only
when the value is exactly the string `true`.

The flag must stay false for local development over plain HTTP. A browser
drops a secure cookie that arrives over an unencrypted connection, so the
session does not round-trip and the application appears to be signed out.

In production the site runs over HTTPS, so the flag should be true.

## A note on the CORS origin

The repository notes state that the allowed origins are hardcoded in the
router and that `FRONTEND_URL` does not control them. That note is stale. The
router reads the allowed origin from the configuration, so `FRONTEND_URL`
controls the CORS behaviour.

## The compose services

`docker-compose.yml` at the repository root defines three services.

The `db` service builds PostgreSQL 16 from `backend/Dockerfile.db`. It reads
the Postgres user, the password, and the database name from the root `.env`
file. It has a health check that runs `pg_isready`, and it stores the data in
the `fcabl_pgdata` volume.

The `api` service builds the Go binary from `backend/Dockerfile`. It reads the
root `.env` file with `env_file`, and the compose file overrides the database
URL so it points at the `db` service. It waits for the database health check
before it starts.

The `caddy` service builds the frontend from `frontend/Dockerfile` and serves
it. It reads the site address from the `SITE_ADDRESS` variable.

All three services share the `fcabl-network` bridge network. Every published
port binds to the loopback interface, so the ports are not reachable from
outside the host.

The compose file reads the variables from the root `.env` file. The repository
holds the example file at `backend/.env.example`, so a new setup copies it to
the root as `.env` and fills in the real values.

## The Caddy proxy

`backend/Caddyfile` holds the site configuration. It enables the zstd and
gzip encodings, matches the paths `/api` and `/api/*`, and reverse-proxies
those to the API service. Every other path is served from the static files,
and a request that matches no file falls back to `index.html`, so the
client-side router handles a deep link.

## The images

`backend/Dockerfile` builds the API in two stages. The first stage compiles a
static binary for Linux. The second stage copies that binary into a minimal
Alpine image, creates a non-root user, and runs the binary as that user.

`frontend/Dockerfile` builds the frontend in two stages as well. The first
stage installs the dependencies with `npm ci` and builds the output. The
second stage copies the built output and the Caddy configuration into the
Caddy image.

## The local development setup

The backend runs on the host against a database from compose. The command is
`go run ./cmd/api/main.go` in the `backend` folder.

The frontend runs with `npm run dev` in the `frontend` folder. The Vite dev
server serves the app on port 5173 and proxies the `/api` path to
`http://localhost:8080`.

See [System Overview and Composition Root](../architecture/system-overview.md)
for the runtime topology, and
[Observability, Request Tracing, and Rate Limiting](./observability-and-rate-limiting.md)
for the logging that the deployment produces.
