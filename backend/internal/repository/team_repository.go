package repository

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
)

type TeamRepository interface {
	ListTeams(ctx context.Context) ([]models.TeamResponse, error)
	ListTeamsWithPlayers(ctx context.Context) ([]models.TeamWithPlayersResponse, error)
	GetTeam(ctx context.Context, teamID int64) (models.TeamDetailedResponse, error)
	GetTeamWithPlayers(ctx context.Context, teamID int64) (models.TeamWithPlayersResponse, error)
	CreateTeam(ctx context.Context, team models.CreateTeamRequest) (int64, error)
	UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error
	PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error
	DeleteTeam(ctx context.Context, teamID int64) error
	ListTeamSchedule(ctx context.Context, teamID int64) ([]models.GameDetailedResponse, error)
}

type teamRepository struct {
	queries *Queries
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

func (r *teamRepository) ListTeamsWithPlayers(ctx context.Context) ([]models.TeamWithPlayersResponse, error) {
	rows, err := r.queries.ListTeamsWithPlayersDetailed(ctx)
	if err != nil {
		return nil, err
	}

	teamMap := make(map[int64]*models.TeamWithPlayersResponse)
	for _, row := range rows {
		if _, exists := teamMap[row.ID]; !exists {
			teamMap[row.ID] = &models.TeamWithPlayersResponse{
				TeamDetailedResponse: row.toTeamDetailed(),
				Players:              []models.PlayerInfo{},
			}
		}

		if row.UserID.Valid {
			player := row.toPlayerInfo()
			teamMap[row.ID].Players = append(teamMap[row.ID].Players, player)
		}
	}

	result := make([]models.TeamWithPlayersResponse, 0, len(teamMap))
	for _, team := range teamMap {
		result = append(result, *team)
	}
	return result, nil
}

func (r *teamRepository) GetTeam(ctx context.Context, teamID int64) (models.TeamDetailedResponse, error) {
	team, err := r.queries.GetTeamById(ctx, teamID)
	if err != nil {
		return models.TeamDetailedResponse{}, err
	}
	return team.teamToTeamDetailedResponse(), nil
}

func (r *teamRepository) GetTeamWithPlayers(ctx context.Context, teamID int64) (models.TeamWithPlayersResponse, error) {
	rows, err := r.queries.GetTeamWithPlayersDetailed(ctx, toPgInt8(&teamID))
	if err != nil {
		return models.TeamWithPlayersResponse{}, err
	}

	if len(rows) == 0 {
		team, err := r.queries.GetTeamById(ctx, teamID)
		if err != nil {
			return models.TeamWithPlayersResponse{}, err
		}
		return models.TeamWithPlayersResponse{
			TeamDetailedResponse: team.teamToTeamDetailedResponse(),
			Players:              []models.PlayerInfo{},
		}, nil
	}

	result := models.TeamWithPlayersResponse{
		TeamDetailedResponse: rows[0].toTeamDetailed(),
		Players:              []models.PlayerInfo{},
	}

	for _, row := range rows {
		player := row.toPlayerInfo()
		result.Players = append(result.Players, player)
	}

	return result, nil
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

func (r *teamRepository) ListTeamSchedule(ctx context.Context, teamID int64) ([]models.GameDetailedResponse, error) {
	rows, err := r.queries.ListTeamSchedule(ctx, teamID)
	if err != nil {
		return nil, err
	}
	games := make([]models.GameDetailedResponse, len(rows))
	for i, row := range rows {
		games[i] = row.rowToGameDetailedResponse()
	}
	return games, nil
}

// ----------------------------------------------------------------------------
// Helper functions to convert DB rows to response models
// ----------------------------------------------------------------------------

func (r *Team) teamToTeamResponse() models.TeamResponse {
	return models.TeamResponse{
		ID:   r.ID,
		Name: r.Name,
	}
}

func (r *Team) teamToTeamDetailedResponse() models.TeamDetailedResponse {
	return models.TeamDetailedResponse{
		ID:        r.ID,
		Name:      r.Name,
		CreatedAt: pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt: pgTimestampToTimePtr(r.UpdatedAt),
	}
}

func (r *ListTeamsWithPlayersDetailedRow) toTeamDetailed() models.TeamDetailedResponse {
	return models.TeamDetailedResponse{
		ID:        r.ID,
		Name:      r.Name,
		CreatedAt: pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt: pgTimestampToTimePtr(r.UpdatedAt),
	}
}

func (r *GetTeamWithPlayersDetailedRow) toTeamDetailed() models.TeamDetailedResponse {
	return models.TeamDetailedResponse{
		ID:        r.ID,
		Name:      r.Name,
		CreatedAt: pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt: pgTimestampToTimePtr(r.UpdatedAt),
	}
}

func (r *GetTeamWithPlayersDetailedRow) toPlayerInfo() models.PlayerInfo {
	return models.PlayerInfo{
		ID:           r.PlayerID,
		UserID:       r.UserID,
		FirstName:    r.FirstName,
		LastName:     r.LastName,
		Email:        stringPtr(r.Email),
		PhoneNumber:  stringPtr(r.PhoneNumber),
		JerseyNumber: int4Ptr(r.JerseyNumber),
		FeeRemainder: &r.FeeRemainder,
	}
}

func (r *ListTeamsWithPlayersDetailedRow) toPlayerInfo() models.PlayerInfo {
	return models.PlayerInfo{
		ID:           r.PlayerID.Int64,
		UserID:       r.UserID.Int64,
		FirstName:    r.FirstName.String,
		LastName:     r.LastName.String,
		Email:        stringPtr(r.Email.String),
		PhoneNumber:  stringPtr(r.PhoneNumber.String),
		JerseyNumber: int4Ptr(r.JerseyNumber),
		FeeRemainder: int4Ptr(r.FeeRemainder),
	}
}

func (r *ListTeamScheduleRow) rowToGameDetailedResponse() models.GameDetailedResponse {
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
