---
type: architecture
title: System Overview and Composition Root
description: Explains the FCABL monorepo layout, the runtime topology with Postgres, the Go API, and Caddy, and how the Go composition root wires configuration, the database pool, the JWT service, the services, and the routes.
tags: [architecture, backend, deployment, monorepo, gin]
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
  - id: openwiki-source-4a1775ed1fc3b9c896fad1c0
    resource: repo://backend/internal/db/db.go
  - id: openwiki-source-f10ff6b718c68163b5361fe9
    resource: repo://backend/internal/service/container.go
  - id: openwiki-source-ab96a50b68625a53c14d5cea
    resource: repo://backend/router/router.go
  - id: openwiki-source-b79fbbd921df689b4bbdc82f
    resource: repo://docker-compose.yml
  - id: openwiki-source-cc3f1d0259a2efebbe62cecf
    resource: repo://frontend/Dockerfile
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---

## What the system is

FCABL is the Fairfield County Adult Basketball League application. The league
runs player registration, email verification, a season schedule, per-player
score entry, team rosters, and collection of league fees through Stripe.

## The repository layout

The repository holds two applications.

- `backend/` is a Go API built on Gin with PostgreSQL and sqlc.
- `frontend/` is a SolidJS single-page application built with Vite.

The root `docker-compose.yml` and the root `README.md` describe how the two
folders run together. The Git history of both folders was merged with path
prefixes, so `git log -- backend/` reaches the pre-merge backend commits.

## The composition root

`backend/cmd/api/main.go` is the only place that knows about every layer. It
runs these steps in order:

1. Load the configuration with `config.Load`. A failure stops the process.
2. Check the required secrets. The process stops when the JWT secret, the
   database URL, the email API key, the Stripe secret key, or the Stripe webhook
   secret is empty.
3. Create the PostgreSQL pool with `db.NewPG` and ping it. A failed ping stops
   the process.
4. Create the JWT service with the secret and the expiration from the config.
5. Create the sqlc query object with `repository.New(pg.DB)`.
6. Build the service container with `service.NewContainer`.
7. Build the router with `router.SetupRouter` and run it on the configured
   port.

The program never recovers from a configuration or database failure at startup.
The intent is that a misconfigured deployment fails loudly instead of serving
broken requests.

## The service container

`backend/internal/service/container.go` is the single wiring point for the
business layer. It creates the password service, creates each repository from
the sqlc query object, creates the Resend email service, and then constructs
every service with the dependencies it needs.

Two services receive two repositories. The team service receives the team
repository and the game detail repository, because the team stats read goes
through the game detail query. The auth service receives the user repository,
the refresh token repository, the password reset repository, the password
service, the JWT service, the email service, the frontend URL, the reset token
lifetime, and the player fee.

The container exposes each service as an interface field. The router reads only
those interface fields.

## The database pool is a process singleton

`backend/internal/db/db.go` holds the pool in a package-level variable and
guards the initialization with `sync.Once`. The first successful call to
`NewPG` creates the pool, and every later call returns the same pool without
creating a new one.

The consequence matters for tests and for any code that calls `NewPG` twice in
one process. The second call returns the first pool, and it ignores the
connection string of the second call. The pool is also never closed by the
application, because the process owns it for its whole lifetime.

## The route surface

`backend/router/router.go` creates the Gin engine. It enables the recovery
middleware, adds the request context middleware, and configures CORS with the
frontend URL from the config as the only allowed origin.

All routes live under the `/api` prefix. The router divides them into four
groups:

- public routes, which need no session,
- protected routes, which need a valid session,
- authorized user routes, which need a session and pass the ownership check,
- admin routes, which need a session and the admin role.

The handler construction happens in the router, one handler per service. The
rate limiters for the sensitive endpoints are also created here.

## The runtime topology

The compose file defines three services that share the `fcabl-network` bridge
network.

- `db` is PostgreSQL 16 built from `backend/Dockerfile.db`. That image copies
  the schema files and the seed data into the Postgres init directory. The
  service has a health check and the API waits for it to be healthy.
- `api` is the Go binary built from `backend/Dockerfile`. The image builds a
  static binary, copies it into a minimal Alpine image, and runs it as a
  non-root user. It reads the root `.env` file and listens on port 8080.
- `caddy` is built from `frontend/Dockerfile`. It builds the frontend with
  `npm ci` and `npm run build`, then serves the static output with Caddy. The
  Caddy configuration routes `/api` and `/api/*` to the API service and serves
  the built files for every other path, falling back to `index.html` so the
  client-side router can handle deep links.

All published ports bind to the loopback interface only. The site address comes
from the `SITE_ADDRESS` variable.

## The API base path

Every backend route sits under `/api`. The frontend uses the same prefix. In
development the Vite dev server proxies `/api` to `http://localhost:8080`, so
the browser only ever talks to the dev server origin.

See [Backend Layering and Repository Boundaries](./backend-layering.md) for the
layers below the router, and
[Deployment, Configuration, and Secrets](../operations/deployment-and-configuration.md)
for the environment variables and the deploy procedure.
