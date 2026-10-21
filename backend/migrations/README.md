# Database migrations

Migrations live here and are applied by goose. The API binary embeds them
(`migrations.go`) and applies pending ones in two places:

1. **Deploy pipeline (primary).** `.github/workflows/deploy.yml` runs
   `docker compose run --rm api ./api migrate` *before* `docker compose up -d`.
   A failed migration aborts the deploy while the previous containers keep
   serving, so bad SQL never causes downtime.
2. **API startup (safety net).** `internal/db/migrate.go` runs on boot too. It
   is a no-op once the deploy step has applied everything, and it covers manual
   `docker compose up` runs and rolling back to an older image.

The chain starts at **010**. Files `001`–`009` remain the base snapshot applied
by the postgres initdb scripts on fresh databases, so neither fresh installs nor
the existing production database need any baseline step — goose only ever
applies `010+`.

`00011_allow_fill_in_game_details.sql` folds in the old
`schema/010_allow_fill_in_game_details.sql`, which was never part of the initdb
snapshot and therefore never reached fresh databases.

## Adding a migration

```sh
cd backend
goose -s create <snake_case_name> sql   # creates 00012_<name>.sql, 00013_..., ...
```

(`goose` CLI: `go install github.com/pressly/goose/v3/cmd/goose@latest`)

Write the change under `-- +goose Up`. Migrations are **forward-only** — skip the
Down section. Rollback is restore-from-backup + redeploy the previous image.

Data changes belong here too: a backfill is just `INSERT`/`UPDATE` under
`-- +goose Up`. It runs exactly once, in a transaction, and is recorded — unlike
the old replay-all deploy loop, which re-ran every file on every deploy.

Then regenerate the query code and commit both:

```sh
sqlc generate
```

Do **not** add migrations to `Dockerfile.db` or `Dockerfile.db.template`. Those
copy the frozen `001`–`009` snapshot for fresh volumes and must keep matching it.

## Applying without a deploy

To apply pending migrations without booting the API or shipping an image:

```sh
ssh -L 5432:127.0.0.1:5432 vps           # the db port is bound to loopback
goose -dir backend/migrations postgres "$DATABASE_URL" up
```

## Notes

- Applied versions are tracked in the `goose_db_version` table. There is no
  advisory lock: this runs a single API instance and the deploy workflow
  serializes runs (`concurrency: production`). If you ever run more than one
  instance, pass `goose.WithSessionLocker(lock.NewPostgresSessionLocker())` to
  `NewProvider` in `internal/db/migrate.go` first.
- A failed migration is a hard error in both paths. Through the deploy step it
  aborts before the container swap; if the step is bypassed, the API
  crash-loops rather than serving a half-migrated schema.
- Statements that can't run in a transaction (e.g. `CREATE INDEX
  CONCURRENTLY`) need `-- +goose NO TRANSACTION` at the top of the file.
