// Package migrations embeds the goose migration files into the API binary,
// so every deployed image carries exactly the migrations it was built with.
//
// Convention:
//   - The base schema (001-009) is applied by the postgres initdb scripts for
//     fresh databases; the goose migration chain starts at 010.
//   - Migrations are forward-only: write a "-- +goose Up" section and skip the
//     Down section. This keeps sqlc codegen working (it reads this directory)
//     and matches our rollback story: restore from backup, redeploy old image.
//   - Create a new one with: goose -s create <name> sql  (run in backend/)
//   - For statements that cannot run in a transaction (e.g.
//     CREATE INDEX CONCURRENTLY), add "-- +goose NO TRANSACTION" at the top.
package migrations

import "embed"

// FS holds the embedded *.sql migration files (may be empty).
//
//go:embed *.sql
var FS embed.FS
