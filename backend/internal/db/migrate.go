package db

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5/stdlib"
	"github.com/pressly/goose/v3"

	"github.com/gbart/fcabl-api/migrations"
)

// Migrate applies any pending goose migrations and returns. It runs on every
// boot: goose records applied versions in the goose_db_version table and takes
// a Postgres advisory lock while migrating, so it is a no-op when there is
// nothing to do and safe if two instances ever race.
//
// A failed migration is a hard error: the container crash-loops instead of
// serving traffic on a half-migrated schema, and the deploy pipeline's
// --wait flag surfaces that as a failed deploy.
func Migrate(ctx context.Context, pg *Postgres) error {
	sqlDB := stdlib.OpenDBFromPool(pg.DB)

	provider, err := goose.NewProvider(goose.DialectPostgres, sqlDB, migrations.FS)
	if err != nil {
		if errors.Is(err, goose.ErrNoMigrations) {
			fmt.Println("No database migrations found, skipping")
			return nil
		}
		return fmt.Errorf("create goose migration provider: %w", err)
	}

	results, err := provider.Up(ctx)
	if err != nil {
		return fmt.Errorf("apply database migrations: %w", err)
	}
	for _, r := range results {
		fmt.Printf("Database migration applied: %s\n", r)
	}
	return nil
}
