# Repo Notes

- Monorepo: `frontend/` (SolidJS + Vite, npm) and `backend/` (Go + Gin + Postgres + sqlc).
- Per-folder notes live in `frontend/AGENTS.md` and `backend/AGENTS.md`.
- Full stack via Docker from the repo root: `cp backend/.env.example .env`, then
  `docker compose up -d --build`. Compose reads env vars from the root `.env`.
- Dev workflow: run the backend on :8080 (`go run cmd/api/main.go` in `backend/`),
  then `npm run dev` in `frontend/` (Vite proxies `/api` to :8080).
- Histories were merged with path prefixes: `git log -- backend/` reaches all
  pre-merge backend commits, and `git revert` works on any of them.

# Task contract and verification

- The task contract lives at `.pi/contract.json` in the repo root. It holds the
  goal, the must-not-break list, and one check command. Write it with the
  `contract` tool, or run `/task`.
- The done gate runs the contract check before the agent reports completion.
  The work is not done while the check fails.

## Checks that exist in this repo

The CI workflow `.github/workflows/ci.yml` is the source of truth. These are the
same commands it runs.

- Backend: `go vet ./... && go test ./... && go build ./cmd/api`, run in
  `backend/`. The tests are mock-based, so this passes without Postgres,
  Stripe, or Resend.
- Frontend: `npm test && npm run build`, run in `frontend/`.
- A change that touches both folders needs one check that covers both. Write a
  small script and point the contract at it.

## Load-bearing surfaces

- The API request and response shapes in `backend/internal/models`. The
  frontend reads them in `frontend/src/api/client.ts`.
- The sqlc-generated code in `backend/internal/repository`. Regenerate it with
  `sqlc generate`. Never hand-edit it.
- The auth cookie names and scopes. `auth_token` is scoped to `/`,
  `refresh_token` is scoped to `/api/auth`.
- The hardcoded CORS origins in `backend/router/router.go`. `FRONTEND_URL` does
  not control them.

<!-- OPENWIKI:START -->

## OpenWiki

This repository has a generated `openwiki/` evidence index. It is optional just-in-time context, not required startup reading.

- Do not enumerate, preload, or search wikis at task start. Use retrieval when the user asks for it, when unfamiliar architecture or dependency behavior materially affects the task, or when source inspection leaves an important uncertainty. Stop once the question is grounded.
- When those conditions apply and OpenWiki retrieval tools are available, use `openwiki_search` for just-in-time context and `openwiki_read` for the relevant complete sections. If search returns `workspace_required`, ask which listed workspace to use and retry with its ID.
- Use `openwiki_list_workspaces` or `openwiki_list_wikis` when workspace membership itself needs to be discovered.
- If the retrieval tools are unavailable, read `openwiki/quickstart.md` and follow its links to the relevant pages.
- Treat source code and tests as authoritative. A brief's unknowns and review items are verification gaps, not automatic requirements.
- Prefer the narrowest quiet validation that proves the changed behavior. Preserve complete failure output.

The scheduled OpenWiki GitHub Actions workflow refreshes the repository wiki. Do not hand-edit generated OpenWiki pages unless explicitly asked; prefer updating source code/docs and letting OpenWiki regenerate.

<!-- OPENWIKI:END -->
