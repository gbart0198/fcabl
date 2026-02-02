package repository

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
)

type GameRepository interface {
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

type gameRepository struct {
	queries *Queries
}

func NewGameRepository(queries *Queries) GameRepository {
	return &gameRepository{queries: queries}
}

func (r *gameRepository) ListGames(ctx context.Context) ([]models.GameResponse, error) {
	games, err := r.queries.ListGames(ctx)
	if err != nil {
		return nil, err
	}
	gameResponses := make([]models.GameResponse, len(games))
	for i, game := range games {
		gameResponses[i] = game.gameToGameResponse()
	}
	return gameResponses, nil
}
func (r *gameRepository) ListGamesWithTeams(ctx context.Context) ([]models.GameDetailedResponse, error) {
	games, err := r.queries.ListGamesWithTeams(ctx)
	if err != nil {
		return nil, err
	}
	gameResponses := make([]models.GameDetailedResponse, len(games))
	for i, game := range games {
		gameResponses[i] = game.rowToGameDetailedResponse()
	}
	return gameResponses, nil
}

func (r *gameRepository) ListGamesByTeamID(ctx context.Context, teamID int64) ([]models.GameDetailedResponse, error) {
	games, err := r.queries.ListGamesByTeam(ctx, teamID)
	if err != nil {
		return nil, err
	}
	gameResponses := make([]models.GameDetailedResponse, len(games))
	for i, game := range games {
		gameResponses[i] = game.rowToGameDetailedResponse()
	}

	return gameResponses, nil
}

func (r *gameRepository) GetGame(ctx context.Context, gameID int64) (models.GameResponse, error) {
	game, err := r.queries.GetGameById(ctx, gameID)
	if err != nil {
		return models.GameResponse{}, err
	}
	return game.gameToGameResponse(), nil
}

func (r *gameRepository) GetGameWithTeams(ctx context.Context, gameID int64) (models.GameDetailedResponse, error) {
	game, err := r.queries.GetGameWithTeams(ctx, gameID)
	if err != nil {
		return models.GameDetailedResponse{}, err
	}
	return game.rowToGameResponse(), nil
}

func (r *gameRepository) CreateGameWithScore(ctx context.Context, game models.CreateGameWithScoreRequest) (int64, error) {
	return r.queries.CreateGameWithScore(ctx, CreateGameWithScoreParams{
		HomeTeamID: *game.HomeTeamID,
		AwayTeamID: *game.AwayTeamID,
		HomeScore:  *game.HomeScore,
		AwayScore:  *game.AwayScore,
		GameTime:   timePtrtoPgTimestamp(game.GameTime),
	})
}

func (r *gameRepository) CreateGameWithoutScore(ctx context.Context, game models.CreateGameWithoutScoreRequest) (int64, error) {
	return r.queries.CreateGameWithoutScore(ctx, CreateGameWithoutScoreParams{
		HomeTeamID: game.HomeTeamID,
		AwayTeamID: game.AwayTeamID,
		GameTime:   game.GameTime,
	})
}
func (r *gameRepository) UpdateGame(ctx context.Context, gameID int64, game models.UpdateGameRequest) error {
	return r.queries.UpdateGame(ctx, UpdateGameParams{
		ID:         gameID,
		HomeTeamID: *game.HomeTeamID,
		AwayTeamID: *game.AwayTeamID,
		HomeScore:  *game.HomeScore,
		AwayScore:  *game.AwayScore,
		GameTime:   timePtrtoPgTimestamp(game.GameTime),
		Status:     *game.Status,
	})
}
func (r *gameRepository) PartialUpdateGame(ctx context.Context, gameID int64, game models.PartialUpdateGameRequest) error {
	return r.queries.UpdateGameDynamic(ctx, UpdateGameDynamicParams{
		ID:         gameID,
		HomeTeamID: toPgInt8(game.HomeTeamID),
		AwayTeamID: toPgInt8(game.AwayTeamID),
		HomeScore:  toPgInt4(game.HomeScore),
		AwayScore:  toPgInt4(game.AwayScore),
		GameTime:   timePtrtoPgTimestamp(game.GameTime),
		Status:     toText(game.Status),
	})
}
func (r *gameRepository) DeleteGame(ctx context.Context, gameID int64) error {
	return r.queries.DeleteGame(ctx, gameID)
}

// ----------------------------------------------------------------------------
// Helper functions to convert DB rows to response models
// ----------------------------------------------------------------------------

func (r *Game) gameToGameResponse() models.GameResponse {
	return models.GameResponse{
		ID:         r.ID,
		HomeTeamID: r.HomeTeamID,
		AwayTeamID: r.AwayTeamID,
		HomeScore:  r.HomeScore,
		AwayScore:  r.AwayScore,
		GameTime:   r.GameTime.Time,
		Status:     r.Status,
	}
}

func (r *GetGameWithTeamsRow) rowToGameResponse() models.GameDetailedResponse {
	return models.GameDetailedResponse{
		ID:           r.ID,
		HomeTeamID:   r.HomeTeamID,
		AwayTeamID:   r.AwayTeamID,
		HomeScore:    r.HomeScore,
		AwayScore:    r.AwayScore,
		GameTime:     r.GameTime.Time,
		Status:       r.Status,
		HomeTeamName: &r.HomeTeamName,
		AwayTeamName: &r.AwayTeamName,
		CreatedAt:    pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt:    pgTimestampToTimePtr(r.UpdatedAt),
	}
}

func (r *ListGamesWithTeamsRow) rowToGameDetailedResponse() models.GameDetailedResponse {
	return models.GameDetailedResponse{
		ID:           r.ID,
		HomeTeamID:   r.HomeTeamID,
		AwayTeamID:   r.AwayTeamID,
		HomeScore:    r.HomeScore,
		AwayScore:    r.AwayScore,
		GameTime:     r.GameTime.Time,
		Status:       r.Status,
		HomeTeamName: &r.HomeTeamName,
		AwayTeamName: &r.AwayTeamName,
		CreatedAt:    pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt:    pgTimestampToTimePtr(r.UpdatedAt),
	}
}

func (r *ListGamesByTeamRow) rowToGameDetailedResponse() models.GameDetailedResponse {
	return models.GameDetailedResponse{
		ID:           r.ID,
		HomeTeamID:   r.HomeTeamID,
		AwayTeamID:   r.AwayTeamID,
		HomeScore:    r.HomeScore,
		AwayScore:    r.AwayScore,
		GameTime:     r.GameTime.Time,
		Status:       r.Status,
		HomeTeamName: &r.HomeName,
		AwayTeamName: &r.AwayName,
		CreatedAt:    pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt:    pgTimestampToTimePtr(r.UpdatedAt),
	}
}
