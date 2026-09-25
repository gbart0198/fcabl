package service

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"time"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gbart/fcabl-api/internal/repository"
	"github.com/jackc/pgx/v5"
)

type AuthService interface {
	Register(ctx context.Context, req models.RegisterRequest) (models.AuthResponse, error)
	Login(ctx context.Context, req models.LoginRequest) (models.AuthResponse, error)
	VerifyToken(ctx context.Context, token string) (models.UserResponse, error)
	GetRefreshToken(ctx context.Context, token string) (models.RefreshTokenResponse, error)
	GenerateAccessToken(ctx context.Context, user models.UserResponse) (models.AuthResponse, error)
	CreateRefreshToken(ctx context.Context, userID int64, token string, expiresAt time.Time) (models.RefreshTokenResponse, error)
	CreateNextRefreshToken(ctx context.Context, userID int64, token string, expiresAt time.Time, prevTokenID int64) (models.RefreshTokenResponse, error)
	InvalidateRefreshTokenFamily(ctx context.Context, tokenID int64) error
	InvalidateRefreshTokensByUserID(ctx context.Context, userID int64) error
	RequestPasswordReset(ctx context.Context, email string) (string, error)
	ResetPassword(ctx context.Context, token string, newPassword string) error
	GoogleLogin(ctx context.Context, googleID, email, firstName, lastName string, emailVerified bool) (models.AuthResponse, error)
}

var ErrInvalidPasswordResetToken = errors.New("invalid or expired password reset token")

type BadRequestError struct {
	Err error
}

func (e BadRequestError) Error() string {
	return e.Err.Error()
}

func (e BadRequestError) Unwrap() error {
	return e.Err
}

type authService struct {
	userRepo          repository.UserRepository
	refreshTokenRepo  repository.RefreshTokenRepository
	passwordResetRepo repository.PasswordResetRepository
	passwordService   auth.PasswordService
	jwtService        auth.JWTService
	emailService      EmailService
	frontendURL       string
	playerFee         int
	resetExpiry       time.Duration
}

func NewAuthService(userRepo repository.UserRepository, refreshTokenRepo repository.RefreshTokenRepository,
	passwordService auth.PasswordService, jwtService auth.JWTService) AuthService {
	return &authService{
		userRepo:         userRepo,
		refreshTokenRepo: refreshTokenRepo,
		passwordService:  passwordService,
		jwtService:       jwtService,
		resetExpiry:      time.Hour,
	}
}

func NewAuthServiceWithPasswordReset(userRepo repository.UserRepository, refreshTokenRepo repository.RefreshTokenRepository,
	passwordResetRepo repository.PasswordResetRepository, passwordService auth.PasswordService, jwtService auth.JWTService,
	emailService EmailService, frontendURL string, resetTokenExpirationMinutes int, playerFee int) AuthService {
	return &authService{
		userRepo:          userRepo,
		refreshTokenRepo:  refreshTokenRepo,
		passwordResetRepo: passwordResetRepo,
		passwordService:   passwordService,
		jwtService:        jwtService,
		emailService:      emailService,
		frontendURL:       frontendURL,
		resetExpiry:       time.Duration(resetTokenExpirationMinutes) * time.Minute,
		playerFee:         playerFee,
	}
}

func (s *authService) Register(ctx context.Context, req models.RegisterRequest) (models.AuthResponse, error) {
	req.Email = normalizeEmail(req.Email)

	_, err := s.userRepo.GetUserByEmail(ctx, req.Email)
	if err == nil {
		slog.WarnContext(ctx, "Registration rejected: email already registered",
			observability.AppendContextFields(ctx)...,
		)
		return models.AuthResponse{}, errors.New("Email already registered")
	} else if !errors.Is(err, pgx.ErrNoRows) {
		slog.ErrorContext(ctx, "Database error checking existing user during registration",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return models.AuthResponse{}, errors.New("Registration failed. Please contact support.")
	}

	if err := s.passwordService.VerifyPasswordStrength(req.Password); err != nil {
		slog.WarnContext(ctx, "Registration rejected: password does not meet strength requirements",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return models.AuthResponse{}, err
	}
	hashedPassword, err := s.passwordService.HashPassword(req.Password)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to hash password during registration",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return models.AuthResponse{}, errors.New("Registration failed. Please contact support.")
	}

	createReq := models.CreateUserRequest{
		Email:       req.Email,
		PhoneNumber: req.PhoneNumber,
		FirstName:   req.FirstName,
		LastName:    req.LastName,
		Role:        "player",
	}

	user, err := s.userRepo.CreateUser(ctx, createReq, hashedPassword, int32(s.playerFee))
	if err != nil {
		slog.ErrorContext(ctx, "Failed to create user during registration",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return models.AuthResponse{}, errors.New("Registration failed. Please contact support.")
	}

	token, err := s.jwtService.GenerateToken(user.ID, user.Email, *user.Role)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to generate access token during registration",
			observability.AppendContextFields(ctx,
				"user_id", user.ID,
				"error", err,
			)...,
		)
		return models.AuthResponse{}, errors.New("Registration failed. Please contact support.")
	}

	return models.AuthResponse{
		Token: token,
		User:  user,
	}, nil
}

func (s *authService) GetRefreshToken(ctx context.Context, token string) (models.RefreshTokenResponse, error) {
	hashedToken := auth.ComputeDigest(token)
	refreshToken, err := s.refreshTokenRepo.GetRefreshToken(ctx, hashedToken)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to retrieve refresh token",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return models.RefreshTokenResponse{}, err
	}
	return refreshToken, nil
}

func (s *authService) CreateRefreshToken(ctx context.Context, userID int64, token string, expiresAt time.Time) (models.RefreshTokenResponse, error) {
	tokenHash := auth.ComputeDigest(token)
	refreshToken, err := s.refreshTokenRepo.CreateNewRefreshToken(ctx, userID, tokenHash, expiresAt)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to create refresh token",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"error", err,
			)...,
		)
		return models.RefreshTokenResponse{}, err
	}
	return refreshToken, nil
}

func (s *authService) CreateNextRefreshToken(ctx context.Context, userID int64, token string, expiresAt time.Time,
	prevTokenID int64) (models.RefreshTokenResponse, error) {
	tokenHash := auth.ComputeDigest(token)
	refreshToken, err := s.refreshTokenRepo.CreateNextRefreshToken(ctx, userID, tokenHash, expiresAt, prevTokenID)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to create next refresh token",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"previous_refresh_token_id", prevTokenID,
				"error", err,
			)...,
		)
		return models.RefreshTokenResponse{}, err
	}
	return refreshToken, nil
}

func (s *authService) InvalidateRefreshTokenFamily(ctx context.Context, tokenID int64) error {
	start := time.Now()
	slog.InfoContext(ctx, "InvalidateRefreshTokenFamily started",
		observability.AppendContextFields(ctx, "refresh_token_id", tokenID)...,
	)
	if err := s.refreshTokenRepo.InvalidateRefreshTokenFamily(ctx, tokenID); err != nil {
		slog.ErrorContext(ctx, "Failed to invalidate refresh token family",
			observability.AppendContextFields(ctx,
				"refresh_token_id", tokenID,
				"duration", time.Since(start),
				"ctx_err", ctx.Err(),
				"error", err,
			)...,
		)
		return err
	}
	slog.InfoContext(ctx, "InvalidateRefreshTokenFamily completed",
		observability.AppendContextFields(ctx,
			"refresh_token_id", tokenID,
			"duration", time.Since(start),
		)...,
	)
	return nil
}

func (s *authService) InvalidateRefreshTokensByUserID(ctx context.Context, userID int64) error {
	if err := s.refreshTokenRepo.InvalidateRefreshTokensByUserID(ctx, userID); err != nil {
		slog.ErrorContext(ctx, "Failed to invalidate refresh tokens by user ID",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"error", err,
			)...,
		)
		return err
	}

	return nil
}

func (s *authService) Login(ctx context.Context, req models.LoginRequest) (models.AuthResponse, error) {
	req.Email = normalizeEmail(req.Email)

	userWithPassword, err := s.userRepo.GetUserByEmailWithPassword(ctx, req.Email)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			slog.WarnContext(ctx, "Login rejected: user not found")
			return models.AuthResponse{}, errors.New("invalid credentials")
		}
		slog.ErrorContext(ctx, "Database error during login",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return models.AuthResponse{}, errors.New("login failed")
	}

	if err := s.passwordService.VerifyPassword(userWithPassword.PasswordHash, req.Password); err != nil {
		slog.WarnContext(ctx, "Login rejected: password verification failed",
			observability.AppendContextFields(ctx,
				"user_id", userWithPassword.ID,
				"error", err,
			)...,
		)
		return models.AuthResponse{}, errors.New("invalid credentials")
	}

	token, err := s.jwtService.GenerateToken(userWithPassword.ID, userWithPassword.Email, *userWithPassword.Role)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to generate access token during login",
			observability.AppendContextFields(ctx,
				"user_id", userWithPassword.ID,
				"error", err,
			)...,
		)
		return models.AuthResponse{}, errors.New("login failed")
	}

	return models.AuthResponse{
		Token: token,
		User: models.UserResponse{
			ID:          userWithPassword.ID,
			Email:       userWithPassword.Email,
			FirstName:   userWithPassword.FirstName,
			LastName:    userWithPassword.LastName,
			Role:        userWithPassword.Role,
			PhoneNumber: userWithPassword.PhoneNumber,
		},
	}, nil
}

func (s *authService) VerifyToken(ctx context.Context, token string) (models.UserResponse, error) {
	claims, err := s.jwtService.ValidateToken(token)
	if err != nil {
		slog.WarnContext(ctx, "Token validation failed",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return models.UserResponse{}, errors.New("invalid or expired token")
	}

	user, err := s.userRepo.GetUserByID(ctx, claims.UserID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			slog.WarnContext(ctx, "Token verification failed: user not found",
				observability.AppendContextFields(ctx, "user_id", claims.UserID)...,
			)
			return models.UserResponse{}, errors.New("user not found")
		}
		slog.ErrorContext(ctx, "Database error during token verification",
			observability.AppendContextFields(ctx,
				"user_id", claims.UserID,
				"error", err,
			)...,
		)
		return models.UserResponse{}, errors.New("verification failed")
	}

	return user, nil
}

func (s *authService) RequestPasswordReset(ctx context.Context, email string) (string, error) {
	email = normalizeEmail(email)

	// Find user by email
	user, err := s.userRepo.GetUserByEmail(ctx, email)
	if err != nil {
		if !errors.Is(err, pgx.ErrNoRows) {
			slog.ErrorContext(ctx, "Database error checking user for password reset",
				observability.AppendContextFields(ctx, "error", err)...,
			)
			return "", errors.New("failed to process request")
		}
		// Don't reveal whether email exists for security
		slog.InfoContext(ctx, "Password reset requested for non-existent user")
		return "", nil
	}

	// Generate reset token
	resetToken, err := s.passwordService.GenerateResetToken()
	if err != nil {
		slog.ErrorContext(ctx, "Failed to generate password reset token",
			observability.AppendContextFields(ctx,
				"user_id", user.ID,
				"error", err,
			)...,
		)
		return "", errors.New("failed to process request")
	}

	tokenHash := auth.ComputeDigest(resetToken)
	expiryMinutes := int32(s.resetExpiry / time.Minute)
	if expiryMinutes < 1 {
		expiryMinutes = 1
	}
	if err := s.passwordResetRepo.InvalidateTokensByUserID(ctx, user.ID); err != nil {
		slog.ErrorContext(ctx, "Failed to invalidate existing password reset tokens",
			observability.AppendContextFields(ctx,
				"user_id", user.ID,
				"error", err,
			)...,
		)
		return "", errors.New("failed to process request")
	}
	if _, err := s.passwordResetRepo.CreateToken(ctx, user.ID, tokenHash, expiryMinutes); err != nil {
		slog.ErrorContext(ctx, "Failed to store password reset token",
			observability.AppendContextFields(ctx,
				"user_id", user.ID,
				"error", err,
			)...,
		)
		return "", errors.New("failed to process request")
	}

	resetURL := fmt.Sprintf("%s/password-reset?token=%s", s.frontendURL, resetToken)
	html := buildPasswordResetEmail(user.FirstName, resetURL, int(s.resetExpiry/time.Minute))
	if err := s.emailService.SendEmail(EmailRequest{
		Sender:      "no-reply@fcabl.com",
		Destination: []string{user.Email},
		Subject:     "Reset your FCABL password",
		Content:     html,
	}); err != nil {
		slog.ErrorContext(ctx, "Failed to send password reset email",
			observability.AppendContextFields(ctx,
				"user_id", user.ID,
				"error", err,
			)...,
		)
		return "", errors.New("failed to process request")
	}

	slog.InfoContext(ctx, "Password reset email dispatched",
		observability.AppendContextFields(ctx, "user_id", user.ID)...,
	)

	return resetToken, nil
}

func (s *authService) ResetPassword(ctx context.Context, token string, newPassword string) error {
	// Verify password strength
	if err := s.passwordService.VerifyPasswordStrength(newPassword); err != nil {
		slog.WarnContext(ctx, "Password reset rejected: weak password",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return BadRequestError{Err: err}
	}

	tokenHash := auth.ComputeDigest(token)
	resetRecord, err := s.passwordResetRepo.GetToken(ctx, tokenHash)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			slog.WarnContext(ctx, "Password reset rejected: token not found or expired")
			return BadRequestError{Err: ErrInvalidPasswordResetToken}
		}
		slog.ErrorContext(ctx, "Failed to look up password reset token",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return errors.New("failed to reset password")
	}

	// Hash new password
	hashedPassword, err := s.passwordService.HashPassword(newPassword)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to hash password during password reset",
			observability.AppendContextFields(ctx,
				"user_id", resetRecord.UserID,
				"error", err,
			)...,
		)
		return errors.New("failed to reset password")
	}

	if err := s.userRepo.UpdateUserPassword(ctx, resetRecord.UserID, hashedPassword); err != nil {
		slog.ErrorContext(ctx, "Failed to update user password from reset token",
			observability.AppendContextFields(ctx,
				"user_id", resetRecord.UserID,
				"error", err,
			)...,
		)
		return errors.New("failed to reset password")
	}

	if err := s.refreshTokenRepo.InvalidateRefreshTokensByUserID(ctx, resetRecord.UserID); err != nil {
		slog.ErrorContext(ctx, "Failed to revoke refresh tokens during password reset",
			observability.AppendContextFields(ctx,
				"user_id", resetRecord.UserID,
				"error", err,
			)...,
		)
		return errors.New("failed to reset password")
	}

	if err := s.passwordResetRepo.MarkTokenAsUsed(ctx, tokenHash); err != nil {
		slog.ErrorContext(ctx, "Failed to mark password reset token as used",
			observability.AppendContextFields(ctx,
				"user_id", resetRecord.UserID,
				"error", err,
			)...,
		)
		return errors.New("failed to reset password")
	}

	slog.InfoContext(ctx, "Password reset completed",
		observability.AppendContextFields(ctx, "user_id", resetRecord.UserID)...,
	)

	return nil
}

func buildPasswordResetEmail(firstName, resetURL string, expiryMinutes int) string {
	return fmt.Sprintf(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your password - FCABL</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background-color:#1a1a2e;padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:24px;letter-spacing:2px;">FCABL</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 40px 32px;">
              <h2 style="margin:0 0 16px;color:#1a1a2e;font-size:20px;">Password reset for %s</h2>
              <p style="margin:0 0 24px;color:#4b5563;font-size:15px;line-height:1.6;">
                We received a request to reset your FCABL password. Use the button below to choose a new password.
                This link will expire in <strong>%d minutes</strong>.
              </p>
              <table cellpadding="0" cellspacing="0" style="margin:0 0 32px;">
                <tr>
                  <td style="background-color:#1a1a2e;border-radius:6px;">
                    <a href="%s"
                       style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;letter-spacing:0.5px;">
                      Reset Password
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
          <tr>
            <td style="background-color:#f9fafb;padding:24px 40px;border-top:1px solid #e5e7eb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;text-align:center;">
                If you did not request a password reset, you can safely ignore this email.<br/>
                &copy; FCABL. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`, firstName, expiryMinutes, resetURL, resetURL, resetURL)
}

// GoogleLogin finds or creates a user for a Google OAuth sign-in, then issues a JWT.
// Priority:
//  1. Existing account already linked to this googleID → issue token.
//  2. No existing account → create OAuth user, issue token.
func (s *authService) GoogleLogin(ctx context.Context, googleID, email, firstName, lastName string, emailVerified bool) (models.AuthResponse, error) {
	email = normalizeEmail(email)

	// 1. Look up by Google ID
	user, err := s.userRepo.GetUserByGoogleID(ctx, googleID)
	if err == nil {
		token, err := s.jwtService.GenerateToken(user.ID, user.Email, *user.Role)
		if err != nil {
			slog.ErrorContext(ctx, "Failed to generate access token for Google user",
				observability.AppendContextFields(ctx,
					"user_id", user.ID,
					"error", err,
				)...,
			)
			return models.AuthResponse{}, errors.New("login failed")
		}
		slog.InfoContext(ctx, "Google login matched existing user",
			observability.AppendContextFields(ctx, "user_id", user.ID)...,
		)
		return models.AuthResponse{Token: token, User: user}, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		slog.ErrorContext(ctx, "Database error looking up Google identity",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return models.AuthResponse{}, errors.New("login failed")
	}

	// 2. Create new OAuth user
	user, err = s.userRepo.CreateOAuthUser(ctx, email, firstName, lastName, googleID, emailVerified)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to create OAuth user",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return models.AuthResponse{}, errors.New("Registration failed. Please contact support.")
	}
	token, err := s.jwtService.GenerateToken(user.ID, user.Email, *user.Role)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to generate access token for new OAuth user",
			observability.AppendContextFields(ctx,
				"user_id", user.ID,
				"error", err,
			)...,
		)
		return models.AuthResponse{}, errors.New("Registration failed. Please contact support.")
	}
	slog.InfoContext(ctx, "Google login created new user",
		observability.AppendContextFields(ctx, "user_id", user.ID)...,
	)
	return models.AuthResponse{Token: token, User: user}, nil
}

func (s *authService) GenerateAccessToken(ctx context.Context, user models.UserResponse) (models.AuthResponse, error) {
	token, err := s.jwtService.GenerateToken(user.ID, user.Email, *user.Role)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to generate access token",
			observability.AppendContextFields(ctx,
				"user_id", user.ID,
				"error", err,
			)...,
		)
		return models.AuthResponse{}, errors.New("Failed to generate access token")
	}
	return models.AuthResponse{
		Token: token,
		User:  user,
	}, nil
}
