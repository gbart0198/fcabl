package handlers

import (
	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/db"
	"github.com/gbart/fcabl-api/internal/repository"
)

type Handler struct {
	queries    *repository.Queries
	jwtService auth.JWTService
	config     *config.Config
}

func NewHandler(pg *db.Postgres, jwtService auth.JWTService, cfg *config.Config) *Handler {
	return &Handler{
		queries:    repository.New(pg.DB),
		jwtService: jwtService,
		config:     cfg,
	}
}
