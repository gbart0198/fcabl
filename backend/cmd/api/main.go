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

// @title           fcabl-api
// @version         0.1
// @description     API used for FCABL website
// @contact.name    GitHub
// @contact.url     https://github.com/gbart0198
// @contact.email
// @host            localhost:8080
// @BasePath        /api
// @schemes         http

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

	pg, err := db.NewPG(context.Background(), cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	if err := pg.Ping(context.Background()); err != nil {
		log.Fatalf("Failed to ping database: %v", err)
	}

	fmt.Println("Database connection established")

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
