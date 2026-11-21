# Repo Notes

- Monorepo: `frontend/` (SolidJS + Vite, npm) and `backend/` (Go + Gin + Postgres + sqlc).
- Per-folder notes live in `frontend/AGENTS.md` and `backend/AGENTS.md`.
- Full stack via Docker from the repo root: `cp backend/.env.example .env`, then
  `docker compose up -d --build`. Compose reads env vars from the root `.env`.
- Dev workflow: run the backend on :8080 (`go run cmd/api/main.go` in `backend/`),
  then `npm run dev` in `frontend/` (Vite proxies `/api` to :8080).
- Histories were merged with path prefixes: `git log -- backend/` reaches all
  pre-merge backend commits, and `git revert` works on any of them.
- No code comments (ratchet-enforced in CI). Record non-obvious decisions in `docs/adr/`, file known hacks as issues. Re-run the audit with `/delete-comment`.
- PR descriptions, issues and commit messages: no "Generated with Claude Code" footer or session link (the `Co-Authored-By` trailer is fine).
