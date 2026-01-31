package repository

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
)

type GameDetailRepository interface {
	ListGameDetails(ctx context.Context) ([]models.GameDetailResponse, error)
	ListGameDetailsVerbose(ctx context.Context) ([]models.GameDetailVerboseResponse, error)
	ListGameDetailsByGameID(ctx context.Context, gameID int64) ([]models.GameDetailResponse, error)
	CreateGameDetail(ctx context.Context, arg CreateGameDetailsParams) (models.GameDetailResponse, error)
	UpdateGameDetailsScore(ctx context.Context, gameID int64, playerID int64, score int32) error
	DeleteGameDetail(ctx context.Context, id int64) error
	DeleteGameDetailsByGame(ctx context.Context, gameID int64) error
	DeleteGameDetailsByPlayer(ctx context.Context, playerID int64) error
	DeleteGameDetailsByGameAndPlayer(ctx context.Context, gameID int64, playerID int64) error
}

type gameDetailRepository struct {
	queries *Queries
}

func NewGameDetailRepository(queries *Queries) GameDetailRepository {
	return &gameDetailRepository{queries: queries}
}

func (r *gameDetailRepository) ListGameDetails(ctx context.Context) ([]models.GameDetailResponse, error) {
	rows, err := r.queries.ListGameDetails(ctx)
	if err != nil {
		return nil, err
	}
	details := make([]models.GameDetailResponse, len(rows))
	for i, row := range rows {
		details[i] = rowToGameDetailResponse(&row)
	}
	return details, nil
}

func (r *gameDetailRepository) ListGameDetailsVerbose(ctx context.Context) ([]models.GameDetailVerboseResponse, error) {
	rows, err := r.queries.ListGameDetailsVerbose(ctx)
	if err != nil {
		return nil, err
	}
	details := make([]models.GameDetailVerboseResponse, len(rows))
	for i, row := range rows {
		details[i] = rowToGameDetailVerboseResponse(&row)
	}
	return details, nil
}

func (r *gameDetailRepository) ListGameDetailsByGameID(ctx context.Context, gameID int64) ([]models.GameDetailResponse, error) {
	rows, err := r.queries.ListGameDetailsByGameId(ctx, gameID)
	if err != nil {
		return nil, err
	}
	details := make([]models.GameDetailResponse, len(rows))
	for i, row := range rows {
		details[i] = rowToGameDetailResponse(&row)
	}
	return details, nil
}

func (r *gameDetailRepository) CreateGameDetail(ctx context.Context, arg CreateGameDetailsParams) (models.GameDetailResponse, error) {
	row, err := r.queries.CreateGameDetails(ctx, arg)
	if err != nil {
		return models.GameDetailResponse{}, err
	}
	return rowToGameDetailResponse(&row), nil
}

func (r *gameDetailRepository) UpdateGameDetailsScore(ctx context.Context, gameID int64, playerID int64, score int32) error {
	return r.queries.UpdateGameDetailsScore(ctx, UpdateGameDetailsScoreParams{
		GameID:   gameID,
		PlayerID: playerID,
		Score:    score,
	})
}

func (r *gameDetailRepository) DeleteGameDetail(ctx context.Context, id int64) error {
	return r.queries.DeleteGameDetails(ctx, id)
}

func (r *gameDetailRepository) DeleteGameDetailsByGame(ctx context.Context, gameID int64) error {
	return r.queries.DeleteGameDetailsByGame(ctx, gameID)
}

func (r *gameDetailRepository) DeleteGameDetailsByPlayer(ctx context.Context, playerID int64) error {
	return r.queries.DeleteGameDetailsByPlayer(ctx, playerID)
}

func (r *gameDetailRepository) DeleteGameDetailsByGameAndPlayer(ctx context.Context, gameID int64, playerID int64) error {
	return r.queries.DeleteGameDetailsByGameAndPlayer(ctx, DeleteGameDetailsByGameAndPlayerParams{
		GameID:   gameID,
		PlayerID: playerID,
	})
}

func rowToGameDetailResponse(d *GameDetail) models.GameDetailResponse {
	return models.GameDetailResponse{
		ID:       d.ID,
		GameID:   d.GameID,
		PlayerID: d.PlayerID,
		Score:    d.Score,
	}
}

func rowToGameDetailVerboseResponse(d *ListGameDetailsVerboseRow) models.GameDetailVerboseResponse {
	return models.GameDetailVerboseResponse{
		PlayerID:     d.PlayerID,
		GameID:       d.GameID,
		TeamID:       int8Ptr(d.TeamID),
		FirstName:    d.FirstName,
		LastName:     d.LastName,
		JerseyNumber: int4Ptr(d.JerseyNumber),
		Score:        d.Score,
	}
}
