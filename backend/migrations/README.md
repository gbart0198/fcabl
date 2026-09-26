# Database migrations

Migrations live here and are applied automatically by the API on startup
(see `internal/db/migrate.go`). The chain starts at **010**: files `001`–`009`
remain the base snapshot applied by the postgres initdb scripts on fresh
databases, so neither fresh installs nor the existing production database need
any baseline step — goose only ever applies `010+`.

## Adding a migration

```sh
cd backend
goose -s create <snake_case_name> sql   # creates 00010_<name>.sql, 00011_..., ...
```

(`goose` CLI: `go install github.com/pressly/goose/v3/cmd/goose@latest`)

Write the change under `-- +goose Up`. Migrations are **forward-only** — skip the
Down section. Rollback is restore-from-backup + redeploy the previous image.

Then regenerate the query code and commit both:

```sh
sqlc generate
```

## Notes

- Applied versions are tracked in the `goose_db_version` table; goose takes a
  Postgres advisory lock while migrating.
- A failed migration crashes the API container on purpose: the deploy
  pipeline's health check turns that into a failed deploy instead of serving
  traffic on a half-migrated schema.
- Statements that can't run in a transaction (e.g. `CREATE INDEX
  CONCURRENTLY`) need `-- +goose NO TRANSACTION` at the top of the file.
