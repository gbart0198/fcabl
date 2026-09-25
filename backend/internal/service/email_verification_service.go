package service

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"log/slog"
	"time"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gbart/fcabl-api/internal/repository"
	"github.com/jackc/pgx/v5"
)

var ErrVerificationResendTooSoon = errors.New("verification email was sent recently; please wait 60 seconds")

type EmailVerificationService interface {
	// CreateAndSendVerification generates a token, persists it, and fires the
	// verification email. Intended to be called in a goroutine after registration.
	CreateAndSendVerification(ctx context.Context, userID int64, email, firstName string) error
	// ResendVerification rotates the active token after enforcing a short cooldown.
	ResendVerification(ctx context.Context, userID int64, email, firstName string) error
	// VerifyEmail validates the token, marks the user as verified, and
	// invalidates the token so it cannot be reused.
	VerifyEmail(ctx context.Context, token string) error
}

type emailVerificationService struct {
	repo        repository.EmailVerificationRepository
	emailSvc    EmailService
	frontendURL string
}

func NewEmailVerificationService(
	repo repository.EmailVerificationRepository,
	emailSvc EmailService,
	frontendURL string,
) EmailVerificationService {
	return &emailVerificationService{
		repo:        repo,
		emailSvc:    emailSvc,
		frontendURL: frontendURL,
	}
}

// generateVerificationToken produces a cryptographically secure 128-character
// hex token (64 random bytes encoded as hex).
func generateVerificationToken() (string, error) {
	b := make([]byte, 64)
	if _, err := rand.Read(b); err != nil {
		return "", fmt.Errorf("failed to generate verification token: %w", err)
	}
	return hex.EncodeToString(b), nil
}

func (s *emailVerificationService) CreateAndSendVerification(ctx context.Context, userID int64, email, firstName string) error {
	return s.createAndSendVerification(ctx, userID, email, firstName)
}

func (s *emailVerificationService) ResendVerification(ctx context.Context, userID int64, email, firstName string) error {
	latestToken, err := s.repo.GetLatestTokenByUserID(ctx, userID)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		slog.ErrorContext(ctx, "Failed to get latest verification token",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"error", err,
			)...,
		)
		return err
	}

	if err == nil && time.Since(latestToken.CreatedAt) < time.Minute {
		slog.WarnContext(ctx, "Verification resend requested too soon",
			observability.AppendContextFields(ctx, "user_id", userID)...,
		)
		return ErrVerificationResendTooSoon
	}

	if err := s.repo.InvalidateTokensByUserID(ctx, userID); err != nil {
		slog.ErrorContext(ctx, "Failed to invalidate old verification tokens",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"error", err,
			)...,
		)
		return err
	}

	return s.createAndSendVerification(ctx, userID, email, firstName)
}

func (s *emailVerificationService) createAndSendVerification(ctx context.Context, userID int64, email, firstName string) error {
	token, err := generateVerificationToken()
	if err != nil {
		slog.ErrorContext(ctx, "Failed to generate email verification token",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"error", err,
			)...,
		)
		return err
	}
	tokenHash := auth.ComputeDigest(token)

	expiresAt := time.Now().Add(24 * time.Hour)
	if _, err := s.repo.CreateToken(ctx, userID, tokenHash, expiresAt); err != nil {
		slog.ErrorContext(ctx, "Failed to store email verification token",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"error", err,
			)...,
		)
		return err
	}

	verifyURL := fmt.Sprintf("%s/verify-email?token=%s", s.frontendURL, token)
	html := buildVerificationEmail(firstName, verifyURL)

	if err := s.emailSvc.SendEmail(EmailRequest{
		Sender:      "no-reply@fcabl.com",
		Destination: []string{email},
		Subject:     "Verify your FCABL email address",
		Content:     html,
	}); err != nil {
		slog.ErrorContext(ctx, "Failed to send verification email",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"error", err,
			)...,
		)
		return err
	}

	slog.InfoContext(ctx, "Verification email sent",
		observability.AppendContextFields(ctx, "user_id", userID)...,
	)
	return nil
}

func (s *emailVerificationService) VerifyEmail(ctx context.Context, token string) error {
	tokenHash := auth.ComputeDigest(token)
	record, err := s.repo.GetToken(ctx, tokenHash)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			slog.WarnContext(ctx, "Email verification rejected: token not found")
			return errors.New("invalid or already used verification link")
		}
		slog.ErrorContext(ctx, "Failed to look up verification token",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return errors.New("verification failed")
	}

	if time.Now().After(record.ExpiresAt) {
		// Invalidate the expired token so it cannot be retried.
		if invalidateErr := s.repo.InvalidateToken(ctx, tokenHash); invalidateErr != nil {
			slog.ErrorContext(ctx, "Failed to invalidate expired verification token",
				observability.AppendContextFields(ctx,
					"user_id", record.UserID,
					"error", invalidateErr,
				)...,
			)
		}
		slog.WarnContext(ctx, "Email verification link expired",
			observability.AppendContextFields(ctx, "user_id", record.UserID)...,
		)
		return errors.New("verification link has expired")
	}

	if err := s.repo.VerifyUserEmail(ctx, record.UserID); err != nil {
		slog.ErrorContext(ctx, "Failed to mark user email as verified",
			observability.AppendContextFields(ctx,
				"user_id", record.UserID,
				"error", err,
			)...,
		)
		return errors.New("verification failed")
	}

	if err := s.repo.InvalidateToken(ctx, tokenHash); err != nil {
		// Non-fatal: the user is already verified. Log and continue.
		slog.ErrorContext(ctx, "Failed to invalidate verification token after successful verification",
			observability.AppendContextFields(ctx,
				"user_id", record.UserID,
				"error", err,
			)...,
		)
	}

	slog.InfoContext(ctx, "Email verified successfully",
		observability.AppendContextFields(ctx, "user_id", record.UserID)...,
	)
	return nil
}

// buildVerificationEmail returns the HTML body for the verification email.
func buildVerificationEmail(firstName, verifyURL string) string {
	return fmt.Sprintf(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your email – FCABL</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background-color:#1a1a2e;padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:24px;letter-spacing:2px;">FCABL</h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 40px 32px;">
              <h2 style="margin:0 0 16px;color:#1a1a2e;font-size:20px;">Thanks for signing up, %s!</h2>
              <p style="margin:0 0 24px;color:#4b5563;font-size:15px;line-height:1.6;">
                Welcome to FCABL. To get started, please verify your email address by clicking
                the button below. This link will expire in <strong>24 hours</strong>.
              </p>

              <!-- CTA button -->
              <table cellpadding="0" cellspacing="0" style="margin:0 0 32px;">
                <tr>
                  <td style="background-color:#1a1a2e;border-radius:6px;">
                    <a href="%s"
                       style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;letter-spacing:0.5px;">
                      Verify Email Address
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px;color:#6b7280;font-size:13px;">
                If the button doesn't work, copy and paste this URL into your browser:
              </p>
              <p style="margin:0;word-break:break-all;">
                <a href="%s" style="color:#1a1a2e;font-size:13px;">%s</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f9fafb;padding:24px 40px;border-top:1px solid #e5e7eb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;text-align:center;">
                If you did not create an account with FCABL, you can safely ignore this email.<br/>
                &copy; FCABL. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`, firstName, verifyURL, verifyURL, verifyURL)
}
