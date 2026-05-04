package repository

import (
	"context"
	"time"

	"github.com/gbart/fcabl-api/internal/models"
)

type RefreshTokenRepository interface {
	GetRefreshToken(ctx context.Context, tokenHash string) (models.RefreshTokenResponse, error)
	CreateNewRefreshToken(ctx context.Context, userID int64, tokenHash string, expiresAt time.Time) (models.RefreshTokenResponse, error)
	CreateNextRefreshToken(ctx context.Context, userID int64, tokenHash string, expiresAt time.Time, prevTokenID int64) (models.RefreshTokenResponse, error)
	InvalidateRefreshTokenFamily(ctx context.Context, tokenID int64) error
	InvalidateRefreshTokensByUserID(ctx context.Context, userID int64) error
}

type refreshTokenRepository struct {
	queries *Queries
}

func NewRefreshTokenRepository(queries *Queries) RefreshTokenRepository {
	return &refreshTokenRepository{queries: queries}
}

func (r *refreshTokenRepository) GetRefreshToken(ctx context.Context, tokenHash string) (models.RefreshTokenResponse, error) {
	tokenRow, err := r.queries.GetRefreshTokenByHash(ctx, tokenHash)
	if err != nil {
		return models.RefreshTokenResponse{}, err
	}
	return tokenRow.toRefreshTokenResponse(), nil
}

func (r *refreshTokenRepository) CreateNewRefreshToken(ctx context.Context, userID int64, tokenHash string, expiresAt time.Time) (models.RefreshTokenResponse, error) {
	tokenRow, err := r.queries.CreateNewRefreshToken(ctx, CreateNewRefreshTokenParams{
		UserID:    userID,
		TokenHash: tokenHash,
		ExpiresAt: timePtrtoPgTimestamp(&expiresAt),
	})
	if err != nil {
		return models.RefreshTokenResponse{}, err
	}
	return tokenRow.toRefreshTokenResponse(), nil
}

func (r *refreshTokenRepository) CreateNextRefreshToken(ctx context.Context, userID int64, tokenHash string,
	expiresAt time.Time, prevTokenID int64) (models.RefreshTokenResponse, error) {
	tokenRow, err := r.queries.CreateNextRefreshToken(ctx, CreateNextRefreshTokenParams{
		UserID:    userID,
		TokenHash: tokenHash,
		ExpiresAt: timePtrtoPgTimestamp(&expiresAt),
		ID:        prevTokenID,
	})
	if err != nil {
		return models.RefreshTokenResponse{}, err
	}
	return tokenRow.toRefreshTokenResponse(), nil
}

func (r *refreshTokenRepository) InvalidateRefreshTokenFamily(ctx context.Context, tokenID int64) error {
	return r.queries.InvalidateRefreshTokenFamily(ctx, tokenID)
}

func (r *refreshTokenRepository) InvalidateRefreshTokensByUserID(ctx context.Context, userID int64) error {
	return r.queries.InvalidateRefreshTokensByUserID(ctx, userID)
}

func (r *CreateNextRefreshTokenRow) toRefreshTokenResponse() models.RefreshTokenResponse {
	return models.RefreshTokenResponse{
		ID:        r.ID,
		UserID:    r.UserID,
		ExpiresAt: *pgTimestampToTimePtr(r.ExpiresAt),
	}
}

func (r *GetRefreshTokenByHashRow) toRefreshTokenResponse() models.RefreshTokenResponse {
	return models.RefreshTokenResponse{
		ID:        r.ID,
		UserID:    r.UserID,
		TokenHash: r.TokenHash,
		ExpiresAt: *pgTimestampToTimePtr(r.ExpiresAt),
		Valid:     r.Valid,
	}
}

func (r *CreateNewRefreshTokenRow) toRefreshTokenResponse() models.RefreshTokenResponse {
	return models.RefreshTokenResponse{
		ID:        r.ID,
		UserID:    r.UserID,
		ExpiresAt: *pgTimestampToTimePtr(r.ExpiresAt),
	}
}
