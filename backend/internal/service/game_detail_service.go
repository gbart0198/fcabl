// Package service provides business logic for the application
package service

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type GameDetailService interface {
	ListGameDetails(ctx context.Context, verbose bool) ([]models.GameDetailVerboseResponse, error)
	ListGameDetailsByGameID(ctx context.Context, gameID int64, verbose bool) ([]models.GameDetailVerboseResponse, error)
	CreateGameDetail(ctx context.Context, req models.CreateGameDetailRequest) (int64, error)
	UpdateGameDetailsScore(ctx context.Context, req models.UpdateGameDetailScoreRequest) error
	DeleteGameDetail(ctx context.Context, id int64) error
	DeleteGameDetailsByGame(ctx context.Context, gameID int64) error
	DeleteGameDetailsByPlayer(ctx context.Context, playerID int64) error
	DeleteGameDetailsByGameAndPlayer(ctx context.Context, gameID int64, playerID int64) error
}

type gameDetailService struct {
	repo repository.GameDetailRepository
}

func NewGameDetailService(repo repository.GameDetailRepository) GameDetailService {
	return &gameDetailService{repo: repo}
}

func (s *gameDetailService) ListGameDetails(ctx context.Context, verbose bool) ([]models.GameDetailVerboseResponse, error) {
	if verbose {
		games, err := s.repo.ListGameDetailsVerbose(ctx)
		if err != nil {
			return nil, err
		}
		return games, nil
	} else {
		games, err := s.repo.ListGameDetails(ctx)
		if err != nil {
			return nil, err
		}
		var gameDetails []models.GameDetailVerboseResponse
		for _, game := range games {
			gameDetails = append(gameDetails, game.ToVerbose())
		}
		return gameDetails, nil
	}
}

func (s *gameDetailService) ListGameDetailsByGameID(ctx context.Context, gameID int64, verbose bool) ([]models.GameDetailVerboseResponse, error) {
	if verbose {
		games, err := s.repo.ListGameDetailsByGameIDVerbose(ctx, gameID)
		if err != nil {
			return nil, err
		}
		return games, nil
	} else {
		games, err := s.repo.ListGameDetailsByGameID(ctx, gameID)
		if err != nil {
			return nil, err
		}
		var gameDetails []models.GameDetailVerboseResponse
		for _, game := range games {
			gameDetails = append(gameDetails, game.ToVerbose())
		}
		return gameDetails, nil
	}
}

func (s *gameDetailService) CreateGameDetail(ctx context.Context, req models.CreateGameDetailRequest) (int64, error) {
	return s.repo.CreateGameDetail(ctx, repository.CreateGameDetailsParams{
		GameID:   req.GameID,
		PlayerID: req.PlayerID,
		Score:    *req.Score,
	})
}

func (s *gameDetailService) UpdateGameDetailsScore(ctx context.Context, req models.UpdateGameDetailScoreRequest) error {
	return s.repo.UpdateGameDetailsScore(ctx, req.GameID, req.PlayerID, *req.Score)
}

func (s *gameDetailService) DeleteGameDetail(ctx context.Context, id int64) error {
	return s.repo.DeleteGameDetail(ctx, id)
}

func (s *gameDetailService) DeleteGameDetailsByGame(ctx context.Context, gameID int64) error {
	return s.repo.DeleteGameDetailsByGame(ctx, gameID)
}

func (s *gameDetailService) DeleteGameDetailsByPlayer(ctx context.Context, playerID int64) error {
	return s.repo.DeleteGameDetailsByPlayer(ctx, playerID)
}

func (s *gameDetailService) DeleteGameDetailsByGameAndPlayer(ctx context.Context, gameID int64, playerID int64) error {
	return s.repo.DeleteGameDetailsByGameAndPlayer(ctx, gameID, playerID)
}
