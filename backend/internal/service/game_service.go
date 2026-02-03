package service

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type GameService interface {
	ListGames(ctx context.Context, includes []string) ([]models.GameDetailedResponse, error)
	ListGamesByTeamID(ctx context.Context, teamID int64) ([]models.GameDetailedResponse, error)
	GetGame(ctx context.Context, gameID int64, includes []string) (models.GameDetailedResponse, error)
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

func (s *gameService) ListGames(ctx context.Context, includes []string) ([]models.GameDetailedResponse, error) {
	games, err := s.repo.ListGames(ctx, includes)
	if err != nil {
		return nil, err
	}

	detailedGames := make([]models.GameDetailedResponse, len(games))

	return detailedGames, nil
}

func (s *gameService) ListGamesByTeamID(ctx context.Context, teamID int64) ([]models.GameDetailedResponse, error) {
	return s.repo.ListGamesByTeamID(ctx, teamID)
}

func (s *gameService) GetGame(ctx context.Context, gameID int64, includes []string) (models.GameDetailedResponse, error) {
	return s.repo.GetGame(ctx, gameID, includes)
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
