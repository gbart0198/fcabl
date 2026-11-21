package db

import (
	"context"
	"errors"
	"fmt"
	"log/slog"

	"github.com/jackc/pgx/v5/stdlib"
	"github.com/pressly/goose/v3"

	"github.com/gbart/fcabl-api/migrations"
)

func Migrate(ctx context.Context, pg *Postgres) error {
	sqlDB := stdlib.OpenDBFromPool(pg.DB)
	defer sqlDB.Close()

	provider, err := goose.NewProvider(goose.DialectPostgres, sqlDB, migrations.FS)
	if err != nil {
		if errors.Is(err, goose.ErrNoMigrations) {
			slog.InfoContext(ctx, "No database migrations found, skipping")
			return nil
		}
		return fmt.Errorf("create goose migration provider: %w", err)
	}

	results, err := provider.Up(ctx)
	if err != nil {
		return fmt.Errorf("apply database migrations: %w", err)
	}
	for _, r := range results {
		slog.InfoContext(ctx, "Database migration applied",
			"version", r.Source.Version,
			"file", r.Source.Path,
			"duration", r.Duration,
		)
	}

	current, err := provider.GetDBVersion(ctx)
	if err != nil {
		slog.WarnContext(ctx, "Could not read database schema version after migrating",
			"error", err,
		)
		return nil
	}
	slog.InfoContext(ctx, "Database migrations up to date",
		"applied_count", len(results),
		"schema_version", current,
	)
	return nil
}
