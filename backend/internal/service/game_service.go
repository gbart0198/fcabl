package service

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type GameService interface {
	ListGames(ctx context.Context) ([]models.GameResponse, error)
	ListGamesWithTeams(ctx context.Context) ([]models.GameDetailedResponse, error)
	ListGamesByTeamID(ctx context.Context, teamID int64) ([]models.GameDetailedResponse, error)
	GetGame(ctx context.Context, gameID int64) (models.GameResponse, error)
	GetGameWithTeams(ctx context.Context, gameID int64) (models.GameDetailedResponse, error)
	CreateGameWithScore(ctx context.Context, game models.CreateGameWithScoreRequest) (int64, error)
	CreateGameWithoutScore(ctx context.Context, game models.CreateGameWithoutScoreRequest) (int64, error)
	UpdateGame(ctx context.Context, gameID int64, game models.UpdateGameRequest) error
	PartialUpdateGame(ctx context.Context, gameID int64, game models.PartialUpdateGameRequest) error
	DeleteGame(ctx context.Context, gameID int64) error
}

type gameService struct {
	repo repository.GameRepository
}

func NewGameService(repo repository.GameRepository) GameService {
	return &gameService{repo: repo}
}

func (s *gameService) ListGames(ctx context.Context) ([]models.GameResponse, error) {
	return s.repo.ListGames(ctx)
}

func (s *gameService) ListGamesWithTeams(ctx context.Context) ([]models.GameDetailedResponse, error) {
	return s.repo.ListGamesWithTeams(ctx)
}

func (s *gameService) ListGamesByTeamID(ctx context.Context, teamID int64) ([]models.GameDetailedResponse, error) {
	return s.repo.ListGamesByTeamID(ctx, teamID)
}

func (s *gameService) GetGame(ctx context.Context, gameID int64) (models.GameResponse, error) {
	return s.repo.GetGame(ctx, gameID)
}

func (s *gameService) GetGameWithTeams(ctx context.Context, gameID int64) (models.GameDetailedResponse, error) {
	return s.repo.GetGameWithTeams(ctx, gameID)
}

func (s *gameService) CreateGameWithScore(ctx context.Context, game models.CreateGameWithScoreRequest) (int64, error) {
	return s.repo.CreateGameWithScore(ctx, game)
}

func (s *gameService) CreateGameWithoutScore(ctx context.Context, game models.CreateGameWithoutScoreRequest) (int64, error) {
	return s.repo.CreateGameWithoutScore(ctx, game)
}

func (s *gameService) UpdateGame(ctx context.Context, gameID int64, game models.UpdateGameRequest) error {
	return s.repo.UpdateGame(ctx, gameID, game)
}

func (s *gameService) PartialUpdateGame(ctx context.Context, gameID int64, game models.PartialUpdateGameRequest) error {
	return s.repo.PartialUpdateGame(ctx, gameID, game)
}

func (s *gameService) DeleteGame(ctx context.Context, gameID int64) error {
	return s.repo.DeleteGame(ctx, gameID)
}
