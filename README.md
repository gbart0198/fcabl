# FCABL

Fairfield County Adult Basketball League — full-stack app in a single repository.

## Layout

- `frontend/` — SolidJS + Vite SPA (previously the `gbart0198/fcabl` repo)
- `backend/` — Go (Gin) API, Postgres, sqlc (previously the `gbart0198/fcabl-api` repo)

Both folders keep their complete pre-merge history. Old commits were rewritten so
their paths include the folder prefix, which means `git log -- backend/`,
`git blame`, and `git revert <old-sha>` all work across the whole history.

## Running with Docker (production-style)

1. Create an env file at the repo root: `cp backend/.env.example .env`, then fill
   in real values.
2. `docker compose up -d --build`

Services:

- `db` — Postgres 16 with schema and dev seed (built from `backend/Dockerfile.db`)
- `api` — Go API on `127.0.0.1:8080` (built from `backend/Dockerfile`)
- `caddy` — builds the frontend (`frontend/Dockerfile`) and serves it on
  `127.0.0.1:80`, reverse-proxying `/api/*` to the api service

## Local development

Backend (expects Postgres running; see `backend/README.md`):

    cd backend
    go run cmd/api/main.go

Frontend (dev server proxies `/api` to localhost:8080):

    cd frontend
    npm install
    npm run dev

Tests: `npm test` in `frontend/`.
