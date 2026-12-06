package main

import (
	"context"
	"fmt"
	"log/slog"
	"os"
	"time"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/db"
	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gbart/fcabl-api/internal/repository"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gbart/fcabl-api/router"
)

const serviceName = "fcabl-api"

func fatal(msg string, args ...any) {
	slog.Error(msg, args...)
	observability.FlushSentry()
	os.Exit(1)
}

func main() {
	// Install a logger from the process environment straight away so that
	// config loading is logged in the final format; it is rebuilt below once
	// .env has been read.
	observability.SetupLogger(observability.LoggerOptions{
		Level:  os.Getenv("LOG_LEVEL"),
		Format: os.Getenv("LOG_FORMAT"),
		Attrs:  []slog.Attr{slog.String("service", serviceName)},
	})

	cfg, err := config.Load()
	if err != nil {
		fatal("Failed to load configuration", observability.ErrorAttrs(err)...)
	}

	sentryEnabled, err := observability.InitSentry(observability.SentryOptions{
		DSN:              cfg.SentryDSN,
		Environment:      cfg.SentryEnvironment,
		Release:          cfg.SentryRelease,
		TracesSampleRate: cfg.SentryTracesSampleRate,
		ServerName:       serviceName,
	})
	if err != nil {
		// Monitoring is not worth refusing to serve over; run without it.
		slog.Error("Failed to initialize Sentry; continuing without it", observability.ErrorAttrs(err)...)
	}
	defer observability.FlushSentry()

	observability.SetupLogger(observability.LoggerOptions{
		Level:  cfg.LogLevel,
		Format: cfg.LogFormat,
		Attrs:  []slog.Attr{slog.String("service", serviceName)},
		Sentry: sentryEnabled,
	})

	mode := "serve"
	if len(os.Args) > 1 && os.Args[1] == "migrate" {
		mode = "migrate"
	}
	slog.Info("Initializing application",
		"mode", mode,
		"port", cfg.Port,
		"log_level", cfg.LogLevel,
		"log_format", cfg.LogFormat,
		"secure_cookies", cfg.SecureCookies,
		"google_oauth_configured", cfg.GoogleClientID != "" && cfg.GoogleClientSecret != "",
		"sentry_enabled", sentryEnabled,
		"sentry_environment", cfg.SentryEnvironment,
	)

	// Only report which variables are missing, never their values.
	required := []struct{ name, value string }{
		{"JWT_SECRET", cfg.JWTSecret},
		{"DATABASE_URL", cfg.DatabaseURL},
		{"EMAIL_API_KEY", cfg.EmailApiKey},
		{"STRIPE_SECRET_KEY", cfg.StripeSecretKey},
		{"STRIPE_WEBHOOK_SECRET", cfg.StripeWebhookSecret},
	}
	var missing []string
	for _, env := range required {
		if env.value == "" {
			missing = append(missing, env.name)
		}
	}
	if len(missing) > 0 {
		fatal("Required environment variables are missing", "missing_env_vars", missing)
	}

	startedAt := time.Now()
	pg, err := db.NewPG(context.Background(), cfg.DatabaseURL)
	if err != nil {
		fatal("Failed to create database connection pool", observability.ErrorAttrs(err)...)
	}

	if err := pg.Ping(context.Background()); err != nil {
		fatal("Failed to ping database", observability.ErrorAttrs(err)...)
	}

	slog.Info("Database connection established", "duration", time.Since(startedAt))

	if err := db.Migrate(context.Background(), pg); err != nil {
		fatal("Failed to apply database migrations", observability.ErrorAttrs(err)...)
	}

	// The deploy pipeline runs `./api migrate` as its own step before the new
	// containers are started, so a failed migration leaves the previous API
	// serving instead of crash-looping a fresh one. Migrating again on boot is
	// a no-op; it stays as a safety net for manual `docker compose up` runs and
	// for rolling back to an older image.
	if mode == "migrate" {
		slog.Info("Database migrations applied, exiting")
		return
	}

	jwtService := auth.NewJWTService(cfg.JWTSecret, cfg.JWTExpirationMinutes)

	queries := repository.New(pg.DB)
	container := service.NewContainer(queries, cfg, jwtService)

	r := router.SetupRouter(container, cfg, jwtService, sentryEnabled)

	addr := fmt.Sprintf(":%s", cfg.Port)
	slog.Info("Server listening", "addr", addr)

	if err := r.Run(addr); err != nil {
		fatal("Server stopped", append(observability.ErrorAttrs(err), "addr", addr)...)
	}
}
