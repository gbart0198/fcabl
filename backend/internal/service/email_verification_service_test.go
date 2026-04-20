package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/gbart/fcabl-api/internal/repository"
	"github.com/jackc/pgx/v5"
)

type mockEmailVerificationRepo struct {
	latestToken                 repository.EmailVerificationTokenResult
	latestTokenErr              error
	getTokenResult              repository.EmailVerificationTokenResult
	getTokenErr                 error
	createTokenErr              error
	invalidateTokenErr          error
	invalidateTokensByUserIDErr error
	verifyUserEmailErr          error

	createTokenCalled       bool
	invalidateTokenCalled   bool
	invalidateByUserCalled  bool
	verifyUserEmailCalled   bool
	lastCreateTokenUserID   int64
	lastInvalidatedToken    string
	lastInvalidatedByUserID int64
	lastVerifiedUserID      int64
}

func (m *mockEmailVerificationRepo) CreateToken(ctx context.Context, userID int64, token string, expiresAt time.Time) (int64, error) {
	m.createTokenCalled = true
	m.lastCreateTokenUserID = userID
	return 1, m.createTokenErr
}

func (m *mockEmailVerificationRepo) GetToken(ctx context.Context, token string) (repository.EmailVerificationTokenResult, error) {
	return m.getTokenResult, m.getTokenErr
}

func (m *mockEmailVerificationRepo) GetLatestTokenByUserID(ctx context.Context, userID int64) (repository.EmailVerificationTokenResult, error) {
	return m.latestToken, m.latestTokenErr
}

func (m *mockEmailVerificationRepo) InvalidateToken(ctx context.Context, token string) error {
	m.invalidateTokenCalled = true
	m.lastInvalidatedToken = token
	return m.invalidateTokenErr
}

func (m *mockEmailVerificationRepo) InvalidateTokensByUserID(ctx context.Context, userID int64) error {
	m.invalidateByUserCalled = true
	m.lastInvalidatedByUserID = userID
	return m.invalidateTokensByUserIDErr
}

func (m *mockEmailVerificationRepo) VerifyUserEmail(ctx context.Context, userID int64) error {
	m.verifyUserEmailCalled = true
	m.lastVerifiedUserID = userID
	return m.verifyUserEmailErr
}

type mockEmailSender struct {
	sendErr     error
	sendCalled  bool
	lastRequest EmailRequest
}

func (m *mockEmailSender) SendEmail(request EmailRequest) error {
	m.sendCalled = true
	m.lastRequest = request
	return m.sendErr
}

func TestResendVerification_SucceedsAfterCooldownAndRotatesToken(t *testing.T) {
	repo := &mockEmailVerificationRepo{
		latestToken: repository.EmailVerificationTokenResult{UserID: 5, CreatedAt: time.Now().Add(-2 * time.Minute)},
	}
	emailSvc := &mockEmailSender{}
	svc := NewEmailVerificationService(repo, emailSvc, "http://localhost:5173")

	err := svc.ResendVerification(context.Background(), 5, "alice@example.com", "Alice")

	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if !repo.invalidateByUserCalled {
		t.Fatal("expected prior tokens to be invalidated")
	}
	if repo.lastInvalidatedByUserID != 5 {
		t.Fatalf("expected invalidation for user 5, got %d", repo.lastInvalidatedByUserID)
	}
	if !repo.createTokenCalled {
		t.Fatal("expected a new verification token to be created")
	}
	if !emailSvc.sendCalled {
		t.Fatal("expected verification email to be sent")
	}
}

func TestResendVerification_BlocksDuringCooldown(t *testing.T) {
	repo := &mockEmailVerificationRepo{
		latestToken: repository.EmailVerificationTokenResult{UserID: 5, CreatedAt: time.Now().Add(-30 * time.Second)},
	}
	emailSvc := &mockEmailSender{}
	svc := NewEmailVerificationService(repo, emailSvc, "http://localhost:5173")

	err := svc.ResendVerification(context.Background(), 5, "alice@example.com", "Alice")

	if !errors.Is(err, ErrVerificationResendTooSoon) {
		t.Fatalf("expected cooldown error, got %v", err)
	}
	if repo.invalidateByUserCalled {
		t.Fatal("should not invalidate tokens during cooldown window")
	}
	if repo.createTokenCalled {
		t.Fatal("should not create a new token during cooldown window")
	}
	if emailSvc.sendCalled {
		t.Fatal("should not send email during cooldown window")
	}
}

func TestResendVerification_AllowsFirstResendWhenNoPriorToken(t *testing.T) {
	repo := &mockEmailVerificationRepo{latestTokenErr: pgx.ErrNoRows}
	emailSvc := &mockEmailSender{}
	svc := NewEmailVerificationService(repo, emailSvc, "http://localhost:5173")

	err := svc.ResendVerification(context.Background(), 5, "alice@example.com", "Alice")

	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if !repo.invalidateByUserCalled {
		t.Fatal("expected invalidation call even when no prior valid token exists")
	}
	if !repo.createTokenCalled || !emailSvc.sendCalled {
		t.Fatal("expected token creation and email send")
	}
}
