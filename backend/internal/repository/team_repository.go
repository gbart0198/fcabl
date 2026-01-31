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

	// Group rows by team
	teamMap := make(map[int64]*models.TeamWithPlayersResponse)
	for _, row := range rows {
		if _, exists := teamMap[row.ID]; !exists {
			teamMap[row.ID] = &models.TeamWithPlayersResponse{
				TeamDetailedResponse: models.TeamDetailedResponse{
					ID:        row.ID,
					Name:      row.Name,
					CreatedAt: pgTimestampToTimePtr(row.CreatedAt),
					UpdatedAt: pgTimestampToTimePtr(row.UpdatedAt),
				},
				Players: []models.PlayerInfo{},
			}
		}

		// Add player if exists (check if UserID is valid)
		if row.UserID.Valid {
			player := models.PlayerInfo{
				ID:           row.PlayerID.Int64,
				UserID:       row.UserID.Int64,
				FirstName:    row.FirstName.String,
				LastName:     row.LastName.String,
				Email:        stringPtr(row.Email.String),
				PhoneNumber:  stringPtr(row.PhoneNumber.String),
				JerseyNumber: int4Ptr(row.JerseyNumber),
				FeeRemainder: int4Ptr(row.FeeRemainder),
			}
			teamMap[row.ID].Players = append(teamMap[row.ID].Players, player)
		}
	}

	// Convert map to slice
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
		// Team exists but has no players, get team info
		team, err := r.queries.GetTeamById(ctx, teamID)
		if err != nil {
			return models.TeamWithPlayersResponse{}, err
		}
		return models.TeamWithPlayersResponse{
			TeamDetailedResponse: team.teamToTeamDetailedResponse(),
			Players:              []models.PlayerInfo{},
		}, nil
	}

	// First row has team info
	result := models.TeamWithPlayersResponse{
		TeamDetailedResponse: models.TeamDetailedResponse{
			ID:        rows[0].ID,
			Name:      rows[0].Name,
			CreatedAt: pgTimestampToTimePtr(rows[0].CreatedAt),
			UpdatedAt: pgTimestampToTimePtr(rows[0].UpdatedAt),
		},
		Players: []models.PlayerInfo{},
	}

	// Add all players
	for _, row := range rows {
		player := models.PlayerInfo{
			ID:           row.PlayerID,
			UserID:       row.UserID,
			FirstName:    row.FirstName,
			LastName:     row.LastName,
			Email:        stringPtr(row.Email),
			PhoneNumber:  stringPtr(row.PhoneNumber),
			JerseyNumber: int4Ptr(row.JerseyNumber),
			FeeRemainder: &row.FeeRemainder,
		}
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
