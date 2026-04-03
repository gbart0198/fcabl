package repository

import (
	"context"
	"log/slog"

	"github.com/gbart/fcabl-api/internal/models"
)

type TeamRepository interface {
	ListTeams(ctx context.Context, includes []string) ([]models.TeamResponse, error)
	GetTeam(ctx context.Context, teamID int64, includes []string) (models.TeamResponse, error)
	CreateTeam(ctx context.Context, team models.CreateTeamRequest) (models.TeamResponse, error)
	UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error
	PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error
	DeleteTeam(ctx context.Context, teamID int64) error
	GetTeamSchedule(ctx context.Context, teamID int64) ([]models.GameResponse, error)
	GetTeamRoster(ctx context.Context, teamID int64) ([]models.UserResponse, error)
}

type teamRepository struct {
	queries *Queries
}

func (r *teamRepository) logErr(err error) error {
	slog.Error(err.Error())
	return err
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
				if row.UserID.Valid {
					// technically this shouldn't ever be false because this means there are multiple rows for the same team without a user.
					team.Players = append(team.Players, row.toUserResponse())
				}
			} else {
				newTeam := row.toTeamResponse()
				teamMap[row.ID] = &newTeam
				newTeam.Players = []models.UserResponse{}
				if row.UserID.Valid {
					newTeam.Players = []models.UserResponse{row.toUserResponse()}
				}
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
	//includesMap := createIncludesMap(includes)
	// TODO: Update to return players if "players" is included in the includes slice

	row, err := r.queries.GetTeamById(ctx, teamID)

	if err != nil {
		return models.TeamResponse{}, r.logErr(err)
	}

	team := row.toTeamResponse()

	return team, nil
}

func (r *teamRepository) CreateTeam(ctx context.Context, team models.CreateTeamRequest) (models.TeamResponse, error) {
	createdTeam, err := r.queries.CreateTeam(ctx, team.Name)
	if err != nil {
		return models.TeamResponse{}, err
	}
	return createdTeam.toTeamResponse(), nil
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

func (r *teamRepository) GetTeamRoster(ctx context.Context, teamID int64) ([]models.UserResponse, error) {
	rows, err := r.queries.GetTeamRoster(ctx, teamID)
	if err != nil {
		return nil, err
	}
	slog.Info("Fetched team roster", "teamID", teamID, "numPlayers", len(rows))
	players := make([]models.UserResponse, len(rows))
	for i, row := range rows {
		players[i] = row.toUserResponse()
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

func (r *ListTeamsWithPlayersRow) toUserResponse() models.UserResponse {
	return models.UserResponse{
		ID:           *int8Ptr(r.UserID),
		FirstName:    *textPtr(r.FirstName),
		LastName:     *textPtr(r.LastName),
		JerseyNumber: int4Ptr(r.JerseyNumber),
	}
}

func (r *GetTeamRosterRow) toUserResponse() models.UserResponse {
	return models.UserResponse{
		ID:           r.UserID,
		FirstName:    r.FirstName,
		LastName:     r.LastName,
		JerseyNumber: int4Ptr(r.JerseyNumber),
	}
}
