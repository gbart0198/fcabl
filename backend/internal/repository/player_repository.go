package repository

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/jackc/pgx/v5/pgtype"
)

type Player struct {
	ID           int64            `json:"id"`
	UserID       int64            `json:"userId"`
	TeamID       pgtype.Int8      `json:"teamId"`
	FeeRemainder int32            `json:"feeRemainder"`
	JerseyNumber pgtype.Int4      `json:"jerseyNumber"`
	CreatedAt    pgtype.Timestamp `json:"createdAt"`
	UpdatedAt    pgtype.Timestamp `json:"updatedAt"`
}

type PlayerRepository interface {
	ListPlayers(ctx context.Context) ([]models.PlayerResponse, error)
	ListPlayersByUserID(ctx context.Context, userID int64) ([]models.PlayerResponse, error)
	ListPlayersByTeamID(ctx context.Context, teamID int64) ([]models.PlayerResponse, error)
	ListPlayersWithUsers(ctx context.Context) ([]models.PlayerResponse, error)
	GetPlayer(ctx context.Context, playerID int64) (models.PlayerResponse, error)
	GetPlayerWithUser(ctx context.Context, playerID int64) (models.PlayerResponse, error)
	GetPlayerWithTeam(ctx context.Context, playerID int64) (models.PlayerResponse, error)
	CreatePlayer(ctx context.Context, player models.CreatePlayerRequest) (models.PlayerResponse, error)
	UpdatePlayer(ctx context.Context, playerID int64, player models.UpdatePlayerRequest) error
	UpdatePlayerTeam(ctx context.Context, playerID int64, teamID pgtype.Int8) error
	UpdatePlayerRegistrationStatus(ctx context.Context, playerID int64, feeRemainder int32) error
	DeletePlayer(ctx context.Context, playerID int64) error
}

type playerRepository struct {
	queries *Queries
}

func NewPlayerRepository(queries *Queries) PlayerRepository {
	return &playerRepository{queries: queries}
}

func (r *playerRepository) ListPlayers(ctx context.Context) ([]models.PlayerResponse, error) {
	players, err := r.queries.ListPlayers(ctx)
	if err != nil {
		return nil, err
	}
	responses := make([]models.PlayerResponse, len(players))
	for i, player := range players {
		responses[i] = player.toPlayerResponse()
	}
	return responses, nil
}

func (r *playerRepository) ListPlayersByUserID(ctx context.Context, userID int64) ([]models.PlayerResponse, error) {
	player, err := r.queries.GetPlayerByUserId(ctx, userID)
	if err != nil {
		return nil, err
	}
	return []models.PlayerResponse{player.toPlayerResponse()}, nil
}

func (r *playerRepository) ListPlayersByTeamID(ctx context.Context, teamID int64) ([]models.PlayerResponse, error) {
	pgTeamID := pgtype.Int8{Int64: teamID, Valid: true}
	players, err := r.queries.ListPlayersByTeam(ctx, pgTeamID)
	if err != nil {
		return nil, err
	}
	responses := make([]models.PlayerResponse, len(players))
	for i, player := range players {
		responses[i] = player.toPlayerResponse()
	}
	return responses, nil
}

func (r *playerRepository) ListPlayersWithUsers(ctx context.Context) ([]models.PlayerResponse, error) {
	rows, err := r.queries.ListPlayersWithUsers(ctx)
	if err != nil {
		return nil, err
	}
	responses := make([]models.PlayerResponse, len(rows))
	for i, row := range rows {
		responses[i] = row.toPlayerResponse()
	}
	return responses, nil
}

func (r *playerRepository) GetPlayer(ctx context.Context, playerID int64) (models.PlayerResponse, error) {
	player, err := r.queries.GetPlayerById(ctx, playerID)
	if err != nil {
		return models.PlayerResponse{}, err
	}
	return player.toPlayerResponseDetailed(), nil
}

func (r *playerRepository) GetPlayerWithUser(ctx context.Context, playerID int64) (models.PlayerResponse, error) {
	row, err := r.queries.GetPlayerWithUserInfoDetailed(ctx, playerID)
	if err != nil {
		return models.PlayerResponse{}, err
	}
	return row.toPlayerResponseDetailed(), nil
}

func (r *playerRepository) GetPlayerWithTeam(ctx context.Context, playerID int64) (models.PlayerResponse, error) {
	row, err := r.queries.GetPlayerWithUserAndTeamInfo(ctx, playerID)
	if err != nil {
		return models.PlayerResponse{}, err
	}
	return row.toPlayerResponse(), nil
}

func (r *playerRepository) CreatePlayer(ctx context.Context, player models.CreatePlayerRequest) (models.PlayerResponse, error) {
	created, err := r.queries.CreatePlayer(ctx, CreatePlayerParams{
		UserID:       player.UserID,
		TeamID:       player.TeamID,
		FeeRemainder: player.FeeRemainder,
		JerseyNumber: player.JerseyNumber,
	})
	if err != nil {
		return models.PlayerResponse{}, err
	}
	return created.toPlayerResponseDetailed(), nil
}

func (r *playerRepository) UpdatePlayer(ctx context.Context, playerID int64, player models.UpdatePlayerRequest) error {
	return r.queries.UpdatePlayer(ctx, UpdatePlayerParams{
		ID:           playerID,
		TeamID:       player.TeamID,
		FeeRemainder: player.FeeRemainder,
		JerseyNumber: player.JerseyNumber,
	})
}

func (r *playerRepository) UpdatePlayerTeam(ctx context.Context, playerID int64, teamID pgtype.Int8) error {
	return r.queries.UpdatePlayerTeam(ctx, UpdatePlayerTeamParams{
		ID:     playerID,
		TeamID: teamID,
	})
}

func (r *playerRepository) UpdatePlayerRegistrationStatus(ctx context.Context, playerID int64, feeRemainder int32) error {
	return r.queries.UpdatePlayerRegistrationFee(ctx, UpdatePlayerRegistrationFeeParams{
		ID:           playerID,
		FeeRemainder: feeRemainder,
	})
}

func (r *playerRepository) DeletePlayer(ctx context.Context, playerID int64) error {
	return r.queries.DeletePlayer(ctx, playerID)
}

// Helper conversion functions

func (p *Player) toPlayerResponse() models.PlayerResponse {
	return models.PlayerResponse{
		ID:           p.ID,
		UserID:       p.UserID,
		TeamID:       int8Ptr(p.TeamID),
		JerseyNumber: int4Ptr(p.JerseyNumber),
	}
}

func (p *Player) toPlayerResponseDetailed() models.PlayerResponse {
	return models.PlayerResponse{
		ID:           p.ID,
		UserID:       p.UserID,
		TeamID:       int8Ptr(p.TeamID),
		FeeRemainder: int4Ptr(p.JerseyNumber),
		JerseyNumber: int4Ptr(p.JerseyNumber),
		CreatedAt:    pgTimestampToTimePtr(p.CreatedAt),
		UpdatedAt:    pgTimestampToTimePtr(p.UpdatedAt),
	}
}

func (r *ListPlayersWithUsersRow) toPlayerResponse() models.PlayerResponse {
	return models.PlayerResponse{
		ID:           r.ID,
		UserID:       r.UserID,
		TeamID:       int8Ptr(r.TeamID),
		JerseyNumber: int4Ptr(r.JerseyNumber),
		FirstName:    &r.FirstName,
		LastName:     &r.LastName,
		FeeRemainder: &r.FeeRemainder,
	}
}

func (r *GetPlayerWithUserInfoDetailedRow) toPlayerResponseDetailed() models.PlayerResponse {
	return models.PlayerResponse{
		ID:           r.ID,
		UserID:       r.UserID,
		TeamID:       int8Ptr(r.TeamID),
		JerseyNumber: int4Ptr(r.JerseyNumber),
		FirstName:    &r.FirstName,
		LastName:     &r.LastName,
		Email:        stringPtr(r.Email),
		PhoneNumber:  textPtr(r.PhoneNumber),
		Role:         stringPtr(r.Role),
		FeeRemainder: &r.FeeRemainder,
		CreatedAt:    pgTimestampToTimePtr(r.CreatedAt),
		UpdatedAt:    pgTimestampToTimePtr(r.UpdatedAt),
	}
}

func (r *GetPlayerWithUserAndTeamInfoRow) toPlayerResponse() models.PlayerResponse {
	teamName := r.Name
	return models.PlayerResponse{
		ID:           r.ID,
		UserID:       r.UserID,
		TeamID:       int8Ptr(r.TeamID),
		TeamName:     &teamName,
		JerseyNumber: int4Ptr(r.JerseyNumber),
		FirstName:    &r.FirstName,
		LastName:     &r.LastName,
	}
}

func (p *ListPlayersByTeamDetailedRow) toPlayerResponse() models.PlayerResponse {
	return models.PlayerResponse{
		ID:           p.ID,
		UserID:       p.UserID,
		TeamID:       int8Ptr(p.TeamID),
		JerseyNumber: int4Ptr(p.JerseyNumber),
		FirstName:    &p.FirstName,
		LastName:     &p.LastName,
	}
}
