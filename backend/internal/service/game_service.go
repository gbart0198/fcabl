package service

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type GameService interface {
	ListGames(ctx context.Context, includes []string) ([]models.GameResponse, error)
	ListGamesByTeamID(ctx context.Context, teamID int64, includes []string) ([]models.GameResponse, error)
	GetGame(ctx context.Context, gameID int64, includes []string) (models.GameResponse, error)
	CreateGameWithScore(ctx context.Context, game models.CreateGameWithScoreRequest) (int64, error)
	CreateGameWithoutScore(ctx context.Context, game models.CreateGameWithoutScoreRequest) (int64, error)
	CreateBulkGames(ctx context.Context, games []models.CreateGameWithoutScoreRequest) error
	UpdateGame(ctx context.Context, gameID int64, game models.UpdateGameRequest) error
	PartialUpdateGame(ctx context.Context, gameID int64, game models.PartialUpdateGameRequest) error
	DeleteGame(ctx context.Context, gameID int64) error
	BackupGames(ctx context.Context) error
	DeleteAllGames(ctx context.Context) error
}

type gameService struct {
	repo repository.GameRepository
}

func NewGameService(repo repository.GameRepository) GameService {
	return &gameService{repo: repo}
}

func (s *gameService) ListGames(ctx context.Context, includes []string) ([]models.GameResponse, error) {
	return s.repo.ListGames(ctx, includes)
}

func (s *gameService) ListGamesByTeamID(ctx context.Context, teamID int64, includes []string) ([]models.GameResponse, error) {
	return s.repo.ListGamesByTeamID(ctx, teamID, includes)
}

func (s *gameService) GetGame(ctx context.Context, gameID int64, includes []string) (models.GameResponse, error) {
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

func (s *gameService) BackupGames(ctx context.Context) error {
	return s.repo.BackupGames(ctx)
}

func (s *gameService) DeleteAllGames(ctx context.Context) error {
	return s.repo.DeleteAllGames(ctx)
}

func (s *gameService) CreateBulkGames(ctx context.Context, games []models.CreateGameWithoutScoreRequest) error {
	for _, game := range games {
		if _, err := s.repo.CreateGameWithoutScore(ctx, game); err != nil {
			return err
		}
	}
	return nil
}
