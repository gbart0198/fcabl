package service

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type TeamService interface {
	ListTeams(ctx context.Context, includePlayers bool) ([]models.TeamResponse, error)
	GetTeam(ctx context.Context, teamID int64, includePlayers bool) (models.TeamResponse, error)
	CreateTeam(ctx context.Context, team models.CreateTeamRequest) (int64, error)
	UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error
	PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error
	DeleteTeam(ctx context.Context, teamID int64) error
	ListTeamSchedule(ctx context.Context, teamID int64) ([]models.GameResponse, error)
}

type teamService struct {
	repo repository.TeamRepository
}

func NewTeamService(repo repository.TeamRepository) TeamService {
	return &teamService{repo: repo}
}

func (s *teamService) ListTeams(ctx context.Context, includePlayers bool) ([]models.TeamResponse, error) {
	if includePlayers {
		return s.repo.ListTeamsWithPlayers(ctx)
	}

	return s.repo.ListTeams(ctx)
}

func (s *teamService) GetTeam(ctx context.Context, teamID int64, includePlayers bool) (models.TeamResponse, error) {
	if includePlayers {
		return s.repo.GetTeamWithPlayers(ctx, teamID)
	}

	return s.repo.GetTeam(ctx, teamID)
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

func (s *teamService) ListTeamSchedule(ctx context.Context, teamID int64) ([]models.GameResponse, error) {
	return s.repo.ListTeamSchedule(ctx, teamID)
}
