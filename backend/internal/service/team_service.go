package service

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type TeamService interface {
	ListTeams(ctx context.Context, includePlayers bool) ([]models.TeamWithPlayersResponse, error)
	GetTeam(ctx context.Context, teamID int64, includePlayers bool) (models.TeamWithPlayersResponse, error)
	CreateTeam(ctx context.Context, team models.CreateTeamRequest) (int64, error)
	UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error
	PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error
	DeleteTeam(ctx context.Context, teamID int64) error
	ListTeamSchedule(ctx context.Context, teamID int64) ([]models.GameDetailedResponse, error)
}

type teamService struct {
	repo repository.TeamRepository
}

func NewTeamService(repo repository.TeamRepository) TeamService {
	return &teamService{repo: repo}
}

func (s *teamService) ListTeams(ctx context.Context, includePlayers bool) ([]models.TeamWithPlayersResponse, error) {
	if includePlayers {
		return s.repo.ListTeamsWithPlayers(ctx)
	}

	teams, err := s.repo.ListTeams(ctx)
	if err != nil {
		return nil, err
	}

	result := make([]models.TeamWithPlayersResponse, len(teams))
	for i, team := range teams {
		result[i] = models.TeamWithPlayersResponse{
			TeamDetailedResponse: models.TeamDetailedResponse{
				ID:   team.ID,
				Name: team.Name,
			},
			Players: []models.PlayerInfo{},
		}
	}
	return result, nil
}

func (s *teamService) GetTeam(ctx context.Context, teamID int64, includePlayers bool) (models.TeamWithPlayersResponse, error) {
	if includePlayers {
		return s.repo.GetTeamWithPlayers(ctx, teamID)
	}

	team, err := s.repo.GetTeam(ctx, teamID)
	if err != nil {
		return models.TeamWithPlayersResponse{}, err
	}

	return models.TeamWithPlayersResponse{
		TeamDetailedResponse: team,
		Players:              []models.PlayerInfo{},
	}, nil
}

func (s *teamService) CreateTeam(ctx context.Context, team models.CreateTeamRequest) (int64, error) {
	return s.repo.CreateTeam(ctx, team)
}

func (s *teamService) UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error {
	return s.repo.UpdateTeam(ctx, teamID, team)
}

func (s *teamService) PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error {
	return s.repo.PartialUpdateTeam(ctx, teamID, team)
}

func (s *teamService) DeleteTeam(ctx context.Context, teamID int64) error {
	return s.repo.DeleteTeam(ctx, teamID)
}

func (s *teamService) ListTeamSchedule(ctx context.Context, teamID int64) ([]models.GameDetailedResponse, error) {
	return s.repo.ListTeamSchedule(ctx, teamID)
}
