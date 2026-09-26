package main

import (
	"context"
	"fmt"
	"log"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/db"
	"github.com/gbart/fcabl-api/internal/repository"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gbart/fcabl-api/router"
)

func main() {
	fmt.Println("Initializing application...")

	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Failed to load configuration: %v", err)
	}

	if cfg.JWTSecret == "" {
		log.Fatal("JWT_SECRET environment variable is required")
	}
	if cfg.DatabaseURL == "" {
		log.Fatal("DATABASE_URL environment variable is required")
	}
	if cfg.EmailApiKey == "" {
		log.Fatal("EMAIL_API_KEY environment variable is required")
	}
	if cfg.StripeSecretKey == "" {
		log.Fatal("STRIPE_SECRET_KEY environment variable is required")
	}
	if cfg.StripeWebhookSecret == "" {
		log.Fatal("STRIPE_WEBHOOK_SECRET environment variable is required")
	}

	pg, err := db.NewPG(context.Background(), cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	if err := pg.Ping(context.Background()); err != nil {
		log.Fatalf("Failed to ping database: %v", err)
	}

	fmt.Println("Database connection established")

	if err := db.Migrate(context.Background(), pg); err != nil {
		log.Fatalf("Failed to apply database migrations: %v", err)
	}

	jwtService := auth.NewJWTService(cfg.JWTSecret, cfg.JWTExpirationMinutes)

	queries := repository.New(pg.DB)
	container := service.NewContainer(queries, cfg, jwtService)

	r := router.SetupRouter(container, cfg, jwtService)

	// Start server
	addr := fmt.Sprintf(":%s", cfg.Port)
	fmt.Printf("Server listening on %s\n", addr)

	if err := r.Run(addr); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
