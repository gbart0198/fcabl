package service

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
	"github.com/jackc/pgx/v5/pgtype"
)

type PlayerService interface {
	ListPlayers(ctx context.Context, userID *int64, teamID *int64) ([]models.PlayerResponse, error)
	ListPlayersWithUsers(ctx context.Context) ([]models.PlayerWithUserResponse, error)
	GetPlayer(ctx context.Context, playerID int64) (models.PlayerDetailedResponse, error)
	GetPlayerWithUser(ctx context.Context, playerID int64) (models.PlayerWithUserResponse, error)
	GetPlayerWithTeam(ctx context.Context, playerID int64) (models.PlayerWithUserResponse, error)
	CreatePlayer(ctx context.Context, player models.CreatePlayerRequest) (models.PlayerDetailedResponse, error)
	UpdatePlayer(ctx context.Context, playerID int64, player models.UpdatePlayerRequest) error
	UpdatePlayerTeam(ctx context.Context, playerID int64, teamID pgtype.Int8) error
	UpdatePlayerRegistrationStatus(ctx context.Context, playerID int64, feeRemainder int32) error
	DeletePlayer(ctx context.Context, playerID int64) error
}

type playerService struct {
	repository repository.PlayerRepository
}

func NewPlayerService(repository repository.PlayerRepository) PlayerService {
	return &playerService{repository: repository}
}

func (s *playerService) ListPlayers(ctx context.Context, userID *int64, teamID *int64) ([]models.PlayerResponse, error) {
	if userID != nil {
		return s.repository.ListPlayersByUserID(ctx, *userID)
	}
	if teamID != nil {
		return s.repository.ListPlayersByTeamID(ctx, *teamID)
	}
	return s.repository.ListPlayers(ctx)
}

func (s *playerService) ListPlayersWithUsers(ctx context.Context) ([]models.PlayerWithUserResponse, error) {
	return s.repository.ListPlayersWithUsers(ctx)
}

func (s *playerService) GetPlayer(ctx context.Context, playerID int64) (models.PlayerDetailedResponse, error) {
	return s.repository.GetPlayer(ctx, playerID)
}

func (s *playerService) GetPlayerWithUser(ctx context.Context, playerID int64) (models.PlayerWithUserResponse, error) {
	return s.repository.GetPlayerWithUser(ctx, playerID)
}

func (s *playerService) GetPlayerWithTeam(ctx context.Context, playerID int64) (models.PlayerWithUserResponse, error) {
	return s.repository.GetPlayerWithTeam(ctx, playerID)
}

func (s *playerService) CreatePlayer(ctx context.Context, player models.CreatePlayerRequest) (models.PlayerDetailedResponse, error) {
	return s.repository.CreatePlayer(ctx, player)
}

func (s *playerService) UpdatePlayer(ctx context.Context, playerID int64, player models.UpdatePlayerRequest) error {
	return s.repository.UpdatePlayer(ctx, playerID, player)
}

func (s *playerService) UpdatePlayerTeam(ctx context.Context, playerID int64, teamID pgtype.Int8) error {
	return s.repository.UpdatePlayerTeam(ctx, playerID, teamID)
}

func (s *playerService) UpdatePlayerRegistrationStatus(ctx context.Context, playerID int64, feeRemainder int32) error {
	return s.repository.UpdatePlayerRegistrationStatus(ctx, playerID, feeRemainder)
}

func (s *playerService) DeletePlayer(ctx context.Context, playerID int64) error {
	return s.repository.DeletePlayer(ctx, playerID)
}
