package repository

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
)

type GameRepository interface {
	ListGames(ctx context.Context) ([]Game, error)
	ListGamesWithTeams(ctx context.Context) ([]ListGamesWithTeamsRow, error)
}

type gameRepository struct {
	queries *Queries
}

func NewGameRepository(queries *Queries) GameRepository {
	return &gameRepository{queries: queries}
}

func (r *gameRepository) ListGames(ctx context.Context) ([]Game, error) {
	return r.queries.ListGames(ctx)
}
func (r *gameRepository) ListGamesWithTeams(ctx context.Context) ([]ListGamesWithTeamsRow, error) {
	return r.queries.ListGamesWithTeams(ctx)
}

func (r *gameRepository) GetGameByID(ctx context.Context, gameID int64, includes []string) (Game, error) {
	// TODO: implement includes (or expose another function for getting this info and call
	// it from the service layer)
	return r.queries.GetGameById(ctx, gameID)
}

func (r *gameRepository) CreateGameWithScore(ctx context.Context, game models.CreateGameWithScoreRequest) (int64, error) {
	return r.queries.CreateGameWithScore(ctx, CreateGameWithScoreParams{
		HomeTeamID: game.HomeTeamID,
		AwayTeamID: game.AwayTeamID,
		HomeScore:  game.HomeScore,
		AwayScore:  game.AwayScore,
		GameTime:   game.GameTime,
	})
}

func (r *gameRepository) CreateGameWithoutScore(ctx context.Context, game models.CreateGameWithoutScoreRequest) (int64, error) {
	return r.queries.CreateGameWithoutScore(ctx, CreateGameWithoutScoreParams{
		HomeTeamID: game.HomeTeamID,
		AwayTeamID: game.AwayTeamID,
		GameTime:   game.GameTime,
	})
}
