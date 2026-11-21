# 0002. Goose migrations on top of a frozen initdb snapshot

- Status: Accepted

## Context

The base schema (`internal/sqlc/schema/001`–`009`) is applied by Postgres initdb scripts on a
fresh volume. Those scripts never run again, so later schema changes need their own mechanism.

## Decision

- **The chain starts at 010.**
  - Ongoing changes are goose migrations in `backend/migrations/`.
  - `00010_baseline.sql` is a deliberate no-op. It proves the machinery works end to end and
    anchors `goose_db_version`.
- **Migrations are embedded in the binary.** `migrations.FS` embeds `*.sql`, so every image
  carries exactly the migrations it was built with. The set may be empty.
- **Migrations are forward-only.**
  - Write a `-- +goose Up` section and no Down section.
  - sqlc reads this directory, so Down sections would break codegen.
  - To roll back, restore from backup and redeploy the old image.
  - Create a migration with `goose -s create <name> sql` from `backend/`.
  - For statements that cannot run in a transaction, such as `CREATE INDEX CONCURRENTLY`, add
    `-- +goose NO TRANSACTION`.
- **Migrations run as a deploy step first.**
  - The deploy runs `./api migrate` in a one-off container before the new containers start.
  - A failed migration therefore leaves the previous API serving, instead of crash-looping a
    fresh one.
- **Migrations also run on boot, as a safety net.**
  - `db.Migrate` runs at startup. It is a no-op when nothing is pending, and it covers manual
    `docker compose up` runs and rollbacks to an older image.
  - A failure is a hard error: the container crash-loops rather than serve a half-migrated
    schema, and `--wait` surfaces this as a failed deploy.
  - Closing goose's `*sql.DB` wrapper does not close the shared pgx pool.
- **There is no advisory lock.**
  - There is a single API instance, and the deploy workflow serializes runs with the
    `production` concurrency group, so migrations cannot race.
  - If that changes, pass `goose.WithSessionLocker(lock.NewPostgresSessionLocker())` to
    `NewProvider`.
- **Orphaned schema files get folded in.**
  - `010_allow_fill_in_game_details.sql` was never in the initdb snapshot, because
    `Dockerfile.db` stops at 009.
  - Before goose, a deploy loop that replayed every schema file was the only thing that applied
    it. Migration `00011` re-applies it idempotently with `DROP CONSTRAINT IF EXISTS`.

## Consequences

- New snapshot files must not be added. All change goes through `migrations/`.
- A destructive migration needs a backup plan, because there is no Down.

## Former comment locations

- `backend/cmd/api/main.go`
- `backend/internal/db/migrate.go`
- `backend/migrations/migrations.go`
- `backend/migrations/00010_baseline.sql`
- `backend/migrations/00011_allow_fill_in_game_details.sql`
- `.github/workflows/deploy.yml`
