package repository

import (
	"context"
	"time"
)

type PasswordResetTokenResult struct {
	ID        int64
	UserID    int64
	TokenHash string
	ExpiresAt time.Time
	Used      bool
	CreatedAt time.Time
}

type PasswordResetRepository interface {
	CreateToken(ctx context.Context, userID int64, tokenHash string, expiryMinutes int32) (int64, error)
	GetToken(ctx context.Context, tokenHash string) (PasswordResetTokenResult, error)
	MarkTokenAsUsed(ctx context.Context, tokenHash string) error
	InvalidateTokensByUserID(ctx context.Context, userID int64) error
	DeleteExpiredTokens(ctx context.Context) error
}

type passwordResetRepository struct {
	queries *Queries
}

func NewPasswordResetRepository(queries *Queries) PasswordResetRepository {
	return &passwordResetRepository{queries: queries}
}

func (r *passwordResetRepository) CreateToken(ctx context.Context, userID int64, tokenHash string, expiryMinutes int32) (int64, error) {
	row, err := r.queries.CreatePasswordResetToken(ctx, CreatePasswordResetTokenParams{
		UserID:        userID,
		Token:         tokenHash,
		ExpiryMinutes: expiryMinutes,
	})
	if err != nil {
		return 0, err
	}
	return row.ID, nil
}

func (r *passwordResetRepository) GetToken(ctx context.Context, tokenHash string) (PasswordResetTokenResult, error) {
	row, err := r.queries.GetPasswordResetToken(ctx, tokenHash)
	if err != nil {
		return PasswordResetTokenResult{}, err
	}

	return PasswordResetTokenResult{
		ID:        row.ID,
		UserID:    row.UserID,
		TokenHash: row.Token,
		ExpiresAt: row.ExpiresAt.Time,
		Used:      row.Used,
		CreatedAt: row.CreatedAt.Time,
	}, nil
}

func (r *passwordResetRepository) MarkTokenAsUsed(ctx context.Context, tokenHash string) error {
	return r.queries.MarkPasswordResetTokenAsUsed(ctx, tokenHash)
}

func (r *passwordResetRepository) InvalidateTokensByUserID(ctx context.Context, userID int64) error {
	return r.queries.InvalidatePasswordResetTokensByUserID(ctx, userID)
}

func (r *passwordResetRepository) DeleteExpiredTokens(ctx context.Context) error {
	return r.queries.DeleteExpiredPasswordResetTokens(ctx)
}
