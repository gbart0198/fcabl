package repository

import (
	"context"
	"log/slog"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/jackc/pgx/v5/pgtype"
)

type TeamRepository interface {
	ListTeams(ctx context.Context, includes []string) ([]models.TeamResponse, error)
	GetTeam(ctx context.Context, teamID int64, includes []string) (models.TeamResponse, error)
	CreateTeam(ctx context.Context, team models.CreateTeamRequest) (int64, error)
	UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error
	PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error
	DeleteTeam(ctx context.Context, teamID int64) error
	ListTeamSchedule(ctx context.Context, teamID int64) ([]models.GameResponse, error)
}

type teamRepository struct {
	queries *Queries
}

func (r *teamRepository) logErr(err error) error {
	slog.Error(err.Error())
	return err
}

type teamRow interface {
	toTeamResponse() models.TeamResponse
}

func NewTeamRepository(queries *Queries) TeamRepository {
	return &teamRepository{queries: queries}
}

func (r *teamRepository) ListTeams(ctx context.Context, includes []string) ([]models.TeamResponse, error) {
	includesMap := createIncludesMap(includes)
	if includesMap["players"] {
		rows, err := r.queries.ListTeamsWithPlayers(ctx)
		if err != nil {
			return nil, r.logErr(err)
		}
		teamMap := make(map[int64]*models.TeamResponse)
		for _, row := range rows {
			if team, ok := teamMap[row.ID]; ok {
				team.Players = append(team.Players, row.toPlayerResponse())
			} else {
				resp := row.toTeamResponse()
				teamMap[row.ID] = &resp
				resp.Players = []models.PlayerResponse{row.toPlayerResponse()}
			}
		}

		teams := make([]models.TeamResponse, 0, len(teamMap))
		for _, val := range teamMap {
			teams = append(teams, *val)
		}
		return teams, nil

	} else {
		rows, err := r.queries.ListTeams(ctx)
		if err != nil {
			return nil, r.logErr(err)
		}
		teams := make([]models.TeamResponse, len(rows))
		for i, row := range rows {
			teams[i] = row.toTeamResponse()
		}

		return teams, nil
	}
}

func (r *teamRepository) GetTeam(ctx context.Context, teamID int64, includes []string) (models.TeamResponse, error) {
	includesMap := createIncludesMap(includes)

	row, err := r.queries.GetTeamById(ctx, teamID)

	if err != nil {
		return models.TeamResponse{}, r.logErr(err)
	}

	team := row.toTeamResponse()

	if includesMap["players"] {
		rows, err := r.queries.ListPlayersByTeamDetailed(ctx, toPgInt8(&teamID))
		if err != nil {
			return models.TeamResponse{}, r.logErr(err)
		}

		team.Players = make([]models.PlayerResponse, len(rows))
		for i, row := range rows {
			team.Players[i] = row.toPlayerResponse()
		}
	}

	return team, nil
}

func (r *teamRepository) CreateTeam(ctx context.Context, team models.CreateTeamRequest) (int64, error) {
	createdTeam, err := r.queries.CreateTeam(ctx, team.Name)
	if err != nil {
		return 0, err
	}
	return createdTeam.ID, nil
}

func (r *teamRepository) UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error {
	return r.queries.UpdateTeamName(ctx, UpdateTeamNameParams{
		ID:   teamID,
		Name: team.Name,
	})
}

func (r *teamRepository) PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error {
	return r.queries.UpdateTeamName(ctx, UpdateTeamNameParams{
		ID:   teamID,
		Name: *team.Name,
	})
}

func (r *teamRepository) DeleteTeam(ctx context.Context, teamID int64) error {
	return r.queries.DeleteTeam(ctx, teamID)
}

func (r *teamRepository) ListTeamSchedule(ctx context.Context, teamID int64) ([]models.GameResponse, error) {
	rows, err := r.queries.ListTeamSchedule(ctx, teamID)
	if err != nil {
		return nil, err
	}
	games := make([]models.GameResponse, len(rows))
	for i, row := range rows {
		games[i] = row.rowToGameResponse()
	}
	return games, nil
}

// ----------------------------------------------------------------------------
// Helper functions to convert DB rows to response models
// ----------------------------------------------------------------------------

func (r *Team) toTeamResponse() models.TeamResponse {
	return models.TeamResponse{
		ID:        r.ID,
		Name:      r.Name,
		CreatedAt: pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt: pgTimestampToTimePtr(r.UpdatedAt),
	}
}

func (r *ListTeamsWithPlayersDetailedRow) toPlayerResource() models.PlayerResponse {
	return models.PlayerResponse{
		ID:           r.PlayerID.Int64,
		UserID:       r.UserID.Int64,
		FirstName:    stringPtrToPtr(r.FirstName),
		LastName:     stringPtrToPtr(r.LastName),
		Email:        stringPtr(r.Email.String),
		PhoneNumber:  stringPtr(r.PhoneNumber.String),
		JerseyNumber: int4Ptr(r.JerseyNumber),
		FeeRemainder: int4Ptr(r.FeeRemainder),
	}
}

func (r *ListTeamScheduleRow) rowToGameResponse() models.GameResponse {
	return models.GameResponse{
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

func stringPtrToPtr(s pgtype.Text) *string {
	if !s.Valid {
		return nil
	}
	return &s.String
}

func (r *ListTeamsWithPlayersRow) toTeamResponse() models.TeamResponse {
	return models.TeamResponse{
		ID:   r.ID,
		Name: r.Name,
	}
}

func (r *ListTeamsWithPlayersRow) toPlayerResponse() models.PlayerResponse {
	return models.PlayerResponse{
		ID:           *int8Ptr(r.PlayerID),
		UserID:       *int8Ptr(r.UserID),
		FirstName:    textPtr(r.FirstName),
		LastName:     textPtr(r.LastName),
		JerseyNumber: int4Ptr(r.JerseyNumber),
	}
}
