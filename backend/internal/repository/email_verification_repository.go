package repository

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

// EmailVerificationTokenResult is the domain model returned from the repository.
type EmailVerificationTokenResult struct {
	TokenHash string
	UserID    int64
	ExpiresAt time.Time
	CreatedAt time.Time
	Valid     bool
}

type EmailVerificationRepository interface {
	CreateToken(ctx context.Context, userID int64, tokenHash string, expiresAt time.Time) (int64, error)
	GetToken(ctx context.Context, tokenHash string) (EmailVerificationTokenResult, error)
	GetLatestTokenByUserID(ctx context.Context, userID int64) (EmailVerificationTokenResult, error)
	InvalidateToken(ctx context.Context, tokenHash string) error
	InvalidateTokensByUserID(ctx context.Context, userID int64) error
	VerifyUserEmail(ctx context.Context, userID int64) error
}

type emailVerificationRepository struct {
	queries *Queries
}

func NewEmailVerificationRepository(queries *Queries) EmailVerificationRepository {
	return &emailVerificationRepository{queries: queries}
}

func (r *emailVerificationRepository) CreateToken(ctx context.Context, userID int64, tokenHash string, expiresAt time.Time) (int64, error) {
	return r.queries.CreateEmailVerificationToken(ctx, CreateEmailVerificationTokenParams{
		UserID:    userID,
		TokenHash: tokenHash,
		ExpiresAt: pgtype.Timestamp{
			Time:  expiresAt,
			Valid: true,
		},
	})
}

func (r *emailVerificationRepository) GetToken(ctx context.Context, tokenHash string) (EmailVerificationTokenResult, error) {
	row, err := r.queries.GetEmailVerificationToken(ctx, tokenHash)
	if err != nil {
		return EmailVerificationTokenResult{}, err
	}
	return EmailVerificationTokenResult{
		TokenHash: row.TokenHash,
		UserID:    row.UserID,
		ExpiresAt: row.ExpiresAt.Time,
		CreatedAt: time.Time{},
		Valid:     row.Valid,
	}, nil
}

func (r *emailVerificationRepository) GetLatestTokenByUserID(ctx context.Context, userID int64) (EmailVerificationTokenResult, error) {
	row, err := r.queries.GetLatestEmailVerificationTokenByUserID(ctx, userID)
	if err != nil {
		return EmailVerificationTokenResult{}, err
	}
	return EmailVerificationTokenResult{
		TokenHash: row.TokenHash,
		UserID:    row.UserID,
		ExpiresAt: row.ExpiresAt.Time,
		CreatedAt: row.CreatedAt.Time,
		Valid:     row.Valid,
	}, nil
}

func (r *emailVerificationRepository) InvalidateToken(ctx context.Context, tokenHash string) error {
	return r.queries.InvalidateEmailVerificationToken(ctx, tokenHash)
}

func (r *emailVerificationRepository) InvalidateTokensByUserID(ctx context.Context, userID int64) error {
	return r.queries.InvalidateEmailVerificationTokensByUserID(ctx, userID)
}

func (r *emailVerificationRepository) VerifyUserEmail(ctx context.Context, userID int64) error {
	return r.queries.VerifyUserEmail(ctx, userID)
}
