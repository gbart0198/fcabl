package repository

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

// EmailVerificationTokenResult is the domain model returned from the repository.
type EmailVerificationTokenResult struct {
	Token     string
	UserID    int64
	ExpiresAt time.Time
	Valid     bool
}

type EmailVerificationRepository interface {
	CreateToken(ctx context.Context, userID int64, token string, expiresAt time.Time) (int64, error)
	GetToken(ctx context.Context, token string) (EmailVerificationTokenResult, error)
	InvalidateToken(ctx context.Context, token string) error
	VerifyUserEmail(ctx context.Context, userID int64) error
}

type emailVerificationRepository struct {
	queries *Queries
}

func NewEmailVerificationRepository(queries *Queries) EmailVerificationRepository {
	return &emailVerificationRepository{queries: queries}
}

func (r *emailVerificationRepository) CreateToken(ctx context.Context, userID int64, token string, expiresAt time.Time) (int64, error) {
	return r.queries.CreateEmailVerificationToken(ctx, CreateEmailVerificationTokenParams{
		UserID: userID,
		Token:  token,
		ExpiresAt: pgtype.Timestamp{
			Time:  expiresAt,
			Valid: true,
		},
	})
}

func (r *emailVerificationRepository) GetToken(ctx context.Context, token string) (EmailVerificationTokenResult, error) {
	row, err := r.queries.GetEmailVerificationToken(ctx, token)
	if err != nil {
		return EmailVerificationTokenResult{}, err
	}
	return EmailVerificationTokenResult{
		Token:     row.Token,
		UserID:    row.UserID,
		ExpiresAt: row.ExpiresAt.Time,
		Valid:     row.Valid,
	}, nil
}

func (r *emailVerificationRepository) InvalidateToken(ctx context.Context, token string) error {
	return r.queries.InvalidateEmailVerificationToken(ctx, token)
}

func (r *emailVerificationRepository) VerifyUserEmail(ctx context.Context, userID int64) error {
	return r.queries.VerifyUserEmail(ctx, userID)
}
