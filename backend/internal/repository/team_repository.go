package repository

import (
	"context"
	"log/slog"

	"github.com/gbart/fcabl-api/internal/models"
)

type TeamRepository interface {
	ListTeams(ctx context.Context, includes []string) ([]models.TeamResponse, error)
	GetTeam(ctx context.Context, teamID int64, includes []string) (models.TeamResponse, error)
	CreateTeam(ctx context.Context, team models.CreateTeamRequest) (int64, error)
	UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error
	PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error
	DeleteTeam(ctx context.Context, teamID int64) error
	GetTeamSchedule(ctx context.Context, teamID int64) ([]models.GameResponse, error)
	GetTeamRoster(ctx context.Context, teamID int64) ([]models.PlayerResponse, error)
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

func (r *teamRepository) GetTeamSchedule(ctx context.Context, teamID int64) ([]models.GameResponse, error) {
	rows, err := r.queries.GetTeamSchedule(ctx, teamID)
	if err != nil {
		return nil, err
	}
	games := make([]models.GameResponse, len(rows))
	for i, row := range rows {
		games[i] = row.toGameResponse()
	}
	return games, nil
}

func (r *teamRepository) GetTeamRoster(ctx context.Context, teamID int64) ([]models.PlayerResponse, error) {
	rows, err := r.queries.GetTeamRoster(ctx, teamID)
	if err != nil {
		return nil, err
	}
	players := make([]models.PlayerResponse, len(rows))
	for i, row := range rows {
		players[i] = row.toPlayerResponse()
	}
	return players, nil
}

func (r *Team) toTeamResponse() models.TeamResponse {
	return models.TeamResponse{
		ID:        r.ID,
		Name:      r.Name,
		CreatedAt: pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt: pgTimestampToTimePtr(r.UpdatedAt),
	}
}

func (r *GetTeamScheduleRow) toGameResponse() models.GameResponse {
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

func (r *GetTeamRosterRow) toPlayerResponse() models.PlayerResponse {
	return models.PlayerResponse{
		ID:           *int8Ptr(r.PlayerID),
		UserID:       *int8Ptr(r.UserID),
		FirstName:    textPtr(r.FirstName),
		LastName:     textPtr(r.LastName),
		JerseyNumber: int4Ptr(r.JerseyNumber),
	}
}
