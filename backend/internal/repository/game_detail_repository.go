package repository

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
)

type GameDetailRepository interface {
	ListGameDetails(ctx context.Context) ([]models.GameDetailResponse, error)
	ListGameDetailsVerbose(ctx context.Context) ([]models.GameDetailResponse, error)
	ListGameDetailsByGameID(ctx context.Context, gameID int64) ([]models.GameDetailResponse, error)
	ListGameDetailsByGameIDVerbose(ctx context.Context, gameID int64) ([]models.GameDetailResponse, error)
	CreateGameDetail(ctx context.Context, arg CreateGameDetailsParams) (int64, error)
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
		details[i] = row.toGameDetailResponse()
	}
	return details, nil
}

func (r *gameDetailRepository) ListGameDetailsVerbose(ctx context.Context) ([]models.GameDetailResponse, error) {
	rows, err := r.queries.ListGameDetailsVerbose(ctx)
	if err != nil {
		return nil, err
	}
	details := make([]models.GameDetailResponse, len(rows))
	for i, row := range rows {
		details[i] = row.toGameDetailVerboseResponse()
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
		details[i] = row.toGameDetailResponse()
	}
	return details, nil
}

func (r *gameDetailRepository) ListGameDetailsByGameIDVerbose(ctx context.Context, gameID int64) ([]models.GameDetailResponse, error) {
	rows, err := r.queries.ListGameDetailsByGameIdVerbose(ctx, gameID)
	if err != nil {
		return nil, err
	}
	details := make([]models.GameDetailResponse, len(rows))
	for i, row := range rows {
		details[i] = row.toGameDetailVerboseResponse()
	}
	return details, nil
}

func (r *gameDetailRepository) CreateGameDetail(ctx context.Context, arg CreateGameDetailsParams) (int64, error) {
	gameDetailID, err := r.queries.CreateGameDetails(ctx, arg)
	if err != nil {
		return -1, err
	}
	return gameDetailID, nil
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

func (d *GameDetail) toGameDetailResponse() models.GameDetailResponse {
	return models.GameDetailResponse{
		ID:       d.ID,
		GameID:   d.GameID,
		PlayerID: d.PlayerID,
		Score:    d.Score,
	}
}

func (d *ListGameDetailsVerboseRow) toGameDetailVerboseResponse() models.GameDetailResponse {
	return models.GameDetailResponse{
		PlayerID:     d.PlayerID,
		GameID:       d.GameID,
		TeamID:       int8Ptr(d.TeamID),
		FirstName:    textPtr(d.FirstName),
		LastName:     textPtr(d.LastName),
		JerseyNumber: int4Ptr(d.JerseyNumber),
		Score:        d.Score,
	}
}

func (d *ListGameDetailsByGameIdVerboseRow) toGameDetailVerboseResponse() models.GameDetailResponse {
	return models.GameDetailResponse{
		PlayerID:     d.PlayerID,
		GameID:       d.GameID,
		TeamID:       int8Ptr(d.TeamID),
		FirstName:    textPtr(d.FirstName),
		LastName:     textPtr(d.LastName),
		JerseyNumber: int4Ptr(d.JerseyNumber),
		Score:        d.Score,
	}
}

func (d *ListGameDetailsByTeamIdVerboseRow) toGameDetailVerboseResponse() models.GameDetailResponse {
	return models.GameDetailResponse{
		PlayerID:     d.PlayerID,
		GameID:       d.GameID,
		TeamID:       int8Ptr(d.TeamID),
		FirstName:    textPtr(d.FirstName),
		LastName:     textPtr(d.LastName),
		JerseyNumber: int4Ptr(d.JerseyNumber),
		Score:        d.Score,
	}
}
