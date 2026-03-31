package service

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type TeamService interface {
	ListTeams(ctx context.Context, includes []string) ([]models.TeamResponse, error)
	GetTeam(ctx context.Context, teamID int64, includes []string) (models.TeamResponse, error)
	CreateTeam(ctx context.Context, team models.CreateTeamRequest) (models.TeamResponse, error)
	UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error
	PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error
	DeleteTeam(ctx context.Context, teamID int64) error
	GetTeamSchedule(ctx context.Context, teamID int64) ([]models.GameResponse, error)
	GetTeamRoster(ctx context.Context, teamID int64) ([]models.UserResponse, error)
	GetTeamStats(ctx context.Context, teamID int64) ([]models.GameDetailResponse, error)
}

type teamService struct {
	teamRepo        repository.TeamRepository
	gameDetailsRepo repository.GameDetailRepository
}

func NewTeamService(teamRepo repository.TeamRepository, gameDetailsRepo repository.GameDetailRepository) TeamService {
	return &teamService{teamRepo: teamRepo, gameDetailsRepo: gameDetailsRepo}
}

func (s *teamService) ListTeams(ctx context.Context, includes []string) ([]models.TeamResponse, error) {
	return s.teamRepo.ListTeams(ctx, includes)
}

func (s *teamService) GetTeam(ctx context.Context, teamID int64, includes []string) (models.TeamResponse, error) {
	return s.teamRepo.GetTeam(ctx, teamID, includes)
}

func (s *teamService) CreateTeam(ctx context.Context, team models.CreateTeamRequest) (models.TeamResponse, error) {
	return s.teamRepo.CreateTeam(ctx, team)
}

func (s *teamService) UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error {
	return s.teamRepo.UpdateTeam(ctx, teamID, team)
}

func (s *teamService) PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error {
	return s.teamRepo.PartialUpdateTeam(ctx, teamID, team)
}

func (s *teamService) DeleteTeam(ctx context.Context, teamID int64) error {
	return s.teamRepo.DeleteTeam(ctx, teamID)
}

func (s *teamService) GetTeamSchedule(ctx context.Context, teamID int64) ([]models.GameResponse, error) {
	return s.teamRepo.GetTeamSchedule(ctx, teamID)
}

func (s *teamService) GetTeamRoster(ctx context.Context, teamID int64) ([]models.UserResponse, error) {
	return s.teamRepo.GetTeamRoster(ctx, teamID)
}

func (s *teamService) GetTeamStats(ctx context.Context, teamID int64) ([]models.GameDetailResponse, error) {
	return s.gameDetailsRepo.ListGameDetailsByTeamID(ctx, teamID)
}
