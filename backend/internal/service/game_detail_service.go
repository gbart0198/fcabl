// Package service provides business logic for the application
package service

import (
	"context"
	"log/slog"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type GameDetailService interface {
	ListGameDetails(ctx context.Context, includes []string) ([]models.GameDetailResponse, error)
	ListGameDetailsByGameID(ctx context.Context, gameID int64, includes []string) ([]models.GameDetailResponse, error)
	ListGameDetailsByTeamID(ctx context.Context, teamID int64) ([]models.GameDetailResponse, error)
	ListGameDetailsByUserID(ctx context.Context, userID int64, includes []string) ([]models.GameDetailResponse, error)
	CreateGameDetail(ctx context.Context, req models.CreateGameDetailRequest) (int64, error)
	UpdateGameDetailsScore(ctx context.Context, req models.UpdateGameDetailScoreRequest) error
	DeleteGameDetail(ctx context.Context, id int64) error
	DeleteGameDetailsByGame(ctx context.Context, gameID int64) error
	DeleteGameDetailsByUser(ctx context.Context, userID int64) error
	DeleteGameDetailsByGameAndUser(ctx context.Context, gameID int64, userID int64) error
}

type gameDetailService struct {
	repo repository.GameDetailRepository
}

func NewGameDetailService(repo repository.GameDetailRepository) GameDetailService {
	return &gameDetailService{repo: repo}
}

func (s *gameDetailService) ListGameDetails(ctx context.Context, includes []string) ([]models.GameDetailResponse, error) {
	games, err := s.repo.ListGameDetails(ctx, includes)
	if err != nil {
		return nil, err
	}
	return games, nil
}

func (s *gameDetailService) ListGameDetailsByGameID(ctx context.Context, gameID int64, includes []string) ([]models.GameDetailResponse, error) {
	slog.Info("Starting ListGameDetailsByGameID with GameId", "gameID", gameID)
	games, err := s.repo.ListGameDetailsByGameID(ctx, gameID, includes)
	if err != nil {
		return nil, err
	}
	return games, nil
}

func (s *gameDetailService) ListGameDetailsByTeamID(ctx context.Context, teamID int64) ([]models.GameDetailResponse, error) {
	games, err := s.repo.ListGameDetailsByTeamID(ctx, teamID)
	if err != nil {
		return nil, err
	}
	return games, nil
}

func (s *gameDetailService) ListGameDetailsByUserID(ctx context.Context, userID int64, includes []string) ([]models.GameDetailResponse, error) {
	games, err := s.repo.ListGameDetailsByUserID(ctx, userID, includes)
	if err != nil {
		return nil, err
	}
	return games, nil
}

func (s *gameDetailService) CreateGameDetail(ctx context.Context, req models.CreateGameDetailRequest) (int64, error) {
	return s.repo.CreateGameDetail(ctx, repository.CreateGameDetailsParams{
		GameID: req.GameID,
		UserID: req.UserID,
		Score:  *req.Score,
	})
}

func (s *gameDetailService) UpdateGameDetailsScore(ctx context.Context, req models.UpdateGameDetailScoreRequest) error {
	return s.repo.UpdateGameDetailsScore(ctx, req.GameID, req.UserID, *req.Score)
}

func (s *gameDetailService) DeleteGameDetail(ctx context.Context, id int64) error {
	return s.repo.DeleteGameDetail(ctx, id)
}

func (s *gameDetailService) DeleteGameDetailsByGame(ctx context.Context, gameID int64) error {
	return s.repo.DeleteGameDetailsByGame(ctx, gameID)
}

func (s *gameDetailService) DeleteGameDetailsByUser(ctx context.Context, userID int64) error {
	return s.repo.DeleteGameDetailsByUser(ctx, userID)
}

func (s *gameDetailService) DeleteGameDetailsByGameAndUser(ctx context.Context, gameID int64, userID int64) error {
	return s.repo.DeleteGameDetailsByGameAndUser(ctx, gameID, userID)
}
