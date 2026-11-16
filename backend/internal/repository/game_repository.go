package repository

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
)

type GameRepository interface {
	ListGames(ctx context.Context, includes []string) ([]models.GameResponse, error)
	ListGamesByTeamID(ctx context.Context, teamID int64, includes []string) ([]models.GameResponse, error)
	GetGame(ctx context.Context, gameID int64, includes []string) (models.GameResponse, error)
	CreateGameWithScore(ctx context.Context, game models.CreateGameWithScoreRequest) (int64, error)
	CreateGameWithoutScore(ctx context.Context, game models.CreateGameWithoutScoreRequest) (int64, error)
	UpdateGame(ctx context.Context, gameID int64, game models.UpdateGameRequest) error
	PartialUpdateGame(ctx context.Context, gameID int64, game models.PartialUpdateGameRequest) error
	DeleteGame(ctx context.Context, gameID int64) error
	BackupGames(ctx context.Context) error
	DeleteAllGames(ctx context.Context) error
}

type gameRepository struct {
	queries *Queries
}

type gameRow interface {
	toGameResponse() models.GameResponse
}

func NewGameRepository(queries *Queries) GameRepository {
	return &gameRepository{queries: queries}
}

func (r *gameRepository) ListGames(ctx context.Context, includes []string) ([]models.GameResponse, error) {
	var gameMap = make(map[int64]*models.GameResponse)
	var includesMap = make(map[string]bool)
	for _, include := range includes {
		includesMap[include] = true
	}
	if includesMap["teams"] {
		rows, err := r.queries.ListGamesWithTeams(ctx)
		if err != nil {
			return nil, logQueryError(ctx, "ListGames", err)
		}
		for _, row := range rows {
			resp := row.toGameResponse()
			gameMap[row.ID] = &resp
		}
	} else {
		rows, err := r.queries.ListGames(ctx)
		if err != nil {
			return nil, logQueryError(ctx, "ListGames", err)
		}
		for _, row := range rows {
			resp := row.toGameResponse()
			gameMap[row.ID] = &resp
		}
	}

	if includesMap["stats"] {
		gameDetails, err := r.queries.ListGameDetailsVerbose(ctx)
		if err != nil {
			return nil, logQueryError(ctx, "ListGames", err)
		}

		for _, detail := range gameDetails {
			if gameRow, ok := gameMap[detail.GameID]; ok {
				if gameRow.HomeTeamID == detail.TeamID.Int64 {
					gameRow.HomeStats = append(gameRow.HomeStats, detail.toGameDetailVerboseResponse())
				} else if gameRow.AwayTeamID == detail.TeamID.Int64 {
					gameRow.AwayStats = append(gameRow.AwayStats, detail.toGameDetailVerboseResponse())
				}
			}
		}
	}

	games := make([]models.GameResponse, 0, len(gameMap))
	for _, val := range gameMap {
		games = append(games, *val)
	}
	return games, nil
}

func (r *gameRepository) ListGamesByTeamID(ctx context.Context, teamID int64, includes []string) ([]models.GameResponse, error) {
	var includesMap = make(map[string]bool)
	for _, include := range includes {
		includesMap[include] = true
	}
	rows, err := r.queries.ListGamesByTeam(ctx, teamID)
	if err != nil {
		return nil, logQueryError(ctx, "ListGamesByTeamID", err)
	}
	if includesMap["stats"] {
		details, err := r.queries.ListGameDetailsByTeamIdVerbose(ctx, toPgInt8(&teamID))
		if err != nil {
			return nil, logQueryError(ctx, "ListGamesByTeamID", err)
		}

		gameMap := make(map[int64]*models.GameResponse)
		for _, row := range rows {
			resp := row.toGameResponse()
			gameMap[row.ID] = &resp
		}

		for _, detail := range details {
			if gameRow, ok := gameMap[detail.GameID]; ok {
				switch detail.TeamID.Int64 {
				case gameRow.HomeTeamID:
					gameRow.HomeStats = append(gameRow.HomeStats, detail.toGameDetailVerboseResponse())
				case gameRow.AwayTeamID:
					gameRow.AwayStats = append(gameRow.AwayStats, detail.toGameDetailVerboseResponse())
				}
			}
		}

		games := make([]models.GameResponse, 0, len(gameMap))
		for _, val := range gameMap {
			games = append(games, *val)
		}
		return games, nil

	} else {
		games := make([]models.GameResponse, 0, len(rows))
		for _, row := range rows {
			games = append(games, row.toGameResponse())
		}
		return games, nil
	}

}

func (r *gameRepository) GetGame(ctx context.Context, gameID int64, includes []string) (models.GameResponse, error) {
	var gameRow gameRow
	var err error
	var includesMap = make(map[string]bool)
	for _, include := range includes {
		includesMap[include] = true
	}

	if includesMap["teams"] {
		gameRow, err = r.queries.GetGameWithTeams(ctx, gameID)
	} else {
		gameRow, err = r.queries.GetGameById(ctx, gameID)
	}

	if err != nil {
		return models.GameResponse{}, logQueryError(ctx, "GetGame", err)
	}
	game := gameRow.toGameResponse()

	if includesMap["stats"] {
		details, err := r.queries.ListGameDetailsByGameIdVerbose(ctx, gameID)
		if err != nil {
			return models.GameResponse{}, logQueryError(ctx, "GetGame", err)
		}

		for _, detail := range details {
			switch detail.TeamID.Int64 {
			case game.HomeTeamID:
				game.HomeStats = append(game.HomeStats, detail.toGameDetailVerboseResponse())
			case game.AwayTeamID:
				game.AwayStats = append(game.AwayStats, detail.toGameDetailVerboseResponse())
			}
		}
	}

	return game, nil
}

func (r *gameRepository) CreateGameWithScore(ctx context.Context, game models.CreateGameWithScoreRequest) (int64, error) {
	return r.queries.CreateGameWithScore(ctx, CreateGameWithScoreParams{
		HomeTeamID: *game.HomeTeamID,
		AwayTeamID: *game.AwayTeamID,
		HomeScore:  *game.HomeScore,
		AwayScore:  *game.AwayScore,
		GameTime:   timePtrtoPgTimestamp(game.GameTime),
		IsPlayoff:  game.IsPlayoff,
	})
}

func (r *gameRepository) CreateGameWithoutScore(ctx context.Context, game models.CreateGameWithoutScoreRequest) (int64, error) {
	return r.queries.CreateGameWithoutScore(ctx, CreateGameWithoutScoreParams{
		HomeTeamID: game.HomeTeamID,
		AwayTeamID: game.AwayTeamID,
		GameTime:   game.GameTime,
		IsPlayoff:  game.IsPlayoff,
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
		IsPlayoff:  toPgBool(game.IsPlayoff),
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
		IsPlayoff:  toPgBool(game.IsPlayoff),
	})
}
func (r *gameRepository) DeleteGame(ctx context.Context, gameID int64) error {
	return r.queries.DeleteGame(ctx, gameID)
}

func (r *gameRepository) BackupGames(ctx context.Context) error {
	return r.queries.BackupGamesToHistory(ctx)
}

func (r *gameRepository) DeleteAllGames(ctx context.Context) error {
	return r.queries.DeleteAllGames(ctx)
}

// ----------------------------------------------------------------------------
// Helper functions to convert DB rows to response models
// ----------------------------------------------------------------------------

func (r Game) toGameResponse() models.GameResponse {
	return models.GameResponse{
		ID:         r.ID,
		HomeTeamID: r.HomeTeamID,
		AwayTeamID: r.AwayTeamID,
		HomeScore:  r.HomeScore,
		AwayScore:  r.AwayScore,
		GameTime:   r.GameTime.Time,
		Status:     r.Status,
		IsPlayoff:  r.IsPlayoff,
	}
}

func (r *ListGamesByTeamRow) toGameResponse() models.GameResponse {
	return models.GameResponse{
		ID:           r.ID,
		HomeTeamID:   r.HomeTeamID,
		AwayTeamID:   r.AwayTeamID,
		HomeScore:    r.HomeScore,
		AwayScore:    r.AwayScore,
		GameTime:     r.GameTime.Time,
		Status:       r.Status,
		IsPlayoff:    r.IsPlayoff,
		HomeTeamName: &r.HomeName,
		AwayTeamName: &r.AwayName,
		CreatedAt:    pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt:    pgTimestampToTimePtr(r.UpdatedAt),
	}
}

func (r *ListGamesWithTeamsRow) toGameResponse() models.GameResponse {
	return models.GameResponse{
		ID:           r.ID,
		HomeTeamID:   r.HomeTeamID,
		AwayTeamID:   r.AwayTeamID,
		HomeScore:    r.HomeScore,
		AwayScore:    r.AwayScore,
		GameTime:     r.GameTime.Time,
		Status:       r.Status,
		IsPlayoff:    r.IsPlayoff,
		HomeTeamName: &r.HomeTeamName,
		AwayTeamName: &r.AwayTeamName,
		CreatedAt:    pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt:    pgTimestampToTimePtr(r.UpdatedAt),
	}
}

func (r GetGameWithTeamsRow) toGameResponse() models.GameResponse {
	return models.GameResponse{
		ID:           r.ID,
		HomeTeamID:   r.HomeTeamID,
		AwayTeamID:   r.AwayTeamID,
		HomeScore:    r.HomeScore,
		AwayScore:    r.AwayScore,
		GameTime:     r.GameTime.Time,
		Status:       r.Status,
		IsPlayoff:    r.IsPlayoff,
		HomeTeamName: &r.HomeTeamName,
		AwayTeamName: &r.AwayTeamName,
		CreatedAt:    pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt:    pgTimestampToTimePtr(r.UpdatedAt),
	}
}
