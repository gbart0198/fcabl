package repository

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/jackc/pgx/v5/pgtype"
)

type TeamRepository interface {
	ListTeams(ctx context.Context) ([]models.TeamResponse, error)
	ListTeamsWithPlayers(ctx context.Context) ([]models.TeamResponse, error)
	GetTeam(ctx context.Context, teamID int64, includes []string) (models.TeamResponse, error)
	GetTeamWithPlayers(ctx context.Context, teamID int64) (models.TeamResponse, error)
	CreateTeam(ctx context.Context, team models.CreateTeamRequest) (int64, error)
	UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error
	PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error
	DeleteTeam(ctx context.Context, teamID int64) error
	ListTeamSchedule(ctx context.Context, teamID int64) ([]models.GameResponse, error)
}

type teamRepository struct {
	queries *Queries
}

type teamRow interface {
	toTeamResponse() models.TeamResponse
}

func NewTeamRepository(queries *Queries) TeamRepository {
	return &teamRepository{queries: queries}
}

func (r *teamRepository) ListTeams(ctx context.Context) ([]models.TeamResponse, error) {
	teams, err := r.queries.ListTeams(ctx)
	if err != nil {
		return nil, err
	}
	teamResponses := make([]models.TeamResponse, len(teams))
	for i, team := range teams {
		teamResponses[i] = team.teamToTeamResponse()
	}
	return teamResponses, nil
}

func (r *teamRepository) ListTeamsWithPlayers(ctx context.Context) ([]models.TeamResponse, error) {
	rows, err := r.queries.ListTeamsWithPlayersDetailed(ctx)
	if err != nil {
		return nil, err
	}

	teamMap := make(map[int64]*models.TeamResponse)
	for _, row := range rows {
		if _, exists := teamMap[row.ID]; !exists {
			teamMap[row.ID] = &models.TeamResponse{
				ID:        row.ID,
				Name:      row.Name,
				CreatedAt: pgTimestampToTimePtr(row.CreatedAt),
				UpdatedAt: pgTimestampToTimePtr(row.UpdatedAt),
				Players:   []models.PlayerResponse{},
			}
		}

		if row.UserID.Valid {
			player := row.toPlayerResource()
			teamMap[row.ID].Players = append(teamMap[row.ID].Players, player)
		}
	}

	result := make([]models.TeamResponse, 0, len(teamMap))
	for _, team := range teamMap {
		result = append(result, *team)
	}
	return result, nil
}

func (r *teamRepository) GetTeam(ctx context.Context, teamID int64, includes []string) (models.TeamResponse, error) {
	includesMap := make(map[string]bool)
	for _, include := range includes {
		includesMap[include] = true
	}

	team, err := r.queries.GetTeamById(ctx, teamID)

	if err != nil {
		return models.TeamResponse{}, err
	}

	if includesMap["players"] {
		// do something to get players
	}

	if includesMap["games"] {
		// do something to get games
	}
	return team.teamToTeamDetailedResponse(), nil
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

func (r *Team) teamToTeamResponse() models.TeamResponse {
	return models.TeamResponse{
		ID:        r.ID,
		Name:      r.Name,
		CreatedAt: pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt: pgTimestampToTimePtr(r.UpdatedAt),
	}
}

func (r *Team) teamToTeamDetailedResponse() models.TeamResponse {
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

func (r *GetTeamWithPlayersDetailedRow) toPlayerResource() models.PlayerResponse {
	return models.PlayerResponse{
		ID:           r.PlayerID,
		UserID:       r.UserID,
		FirstName:    &r.FirstName,
		LastName:     &r.LastName,
		Email:        stringPtr(r.Email),
		PhoneNumber:  stringPtr(r.PhoneNumber),
		JerseyNumber: int4Ptr(r.JerseyNumber),
		FeeRemainder: &r.FeeRemainder,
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
