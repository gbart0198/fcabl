package service

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"time"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/models"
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
	_, err := s.userRepo.GetUserByEmail(ctx, req.Email)
	if err == nil {
		return models.AuthResponse{}, errors.New("email already registered")
	} else if !errors.Is(err, pgx.ErrNoRows) {
		slog.Error("Database error checking existing user", "error", err)
		return models.AuthResponse{}, errors.New("registration failed")
	}

	if err := s.passwordService.VerifyPasswordStrength(req.Password); err != nil {
		slog.Error("Password does not meet strength requirements", "error", err)
		return models.AuthResponse{}, err
	}
	hashedPassword, err := s.passwordService.HashPassword(req.Password)
	if err != nil {
		slog.Error("Failed to hash password", "error", err)
		return models.AuthResponse{}, errors.New("registration failed")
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
		slog.Error("Failed to create user", "error", err)
		return models.AuthResponse{}, errors.New("registration failed")
	}

	token, err := s.jwtService.GenerateToken(user.ID, user.Email, *user.Role)
	if err != nil {
		slog.Error("Failed to generate token", "error", err)
		return models.AuthResponse{}, errors.New("registration failed")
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
		slog.Error("Database error retrieving refresh token", "error", err)
		return models.RefreshTokenResponse{}, err
	}
	return refreshToken, nil
}

func (s *authService) CreateRefreshToken(ctx context.Context, userID int64, token string, expiresAt time.Time) (models.RefreshTokenResponse, error) {
	tokenHash := auth.ComputeDigest(token)
	refreshToken, err := s.refreshTokenRepo.CreateNewRefreshToken(ctx, userID, tokenHash, expiresAt)
	if err != nil {
		slog.Error("Database error creating refresh token", "error", err)
		return models.RefreshTokenResponse{}, err
	}
	return refreshToken, nil
}

func (s *authService) CreateNextRefreshToken(ctx context.Context, userID int64, token string, expiresAt time.Time,
	prevTokenID int64) (models.RefreshTokenResponse, error) {
	tokenHash := auth.ComputeDigest(token)
	refreshToken, err := s.refreshTokenRepo.CreateNextRefreshToken(ctx, userID, tokenHash, expiresAt, prevTokenID)
	if err != nil {
		slog.Error("Database error creating next refresh token", "error", err)
		return models.RefreshTokenResponse{}, err
	}
	return refreshToken, nil
}

func (s *authService) InvalidateRefreshTokenFamily(ctx context.Context, tokenID int64) error {
	start := time.Now()
	slog.Info("InvalidateRefreshTokenFamily started", "tokenID", tokenID)
	if err := s.refreshTokenRepo.InvalidateRefreshTokenFamily(ctx, tokenID); err != nil {
		slog.Error("Database error invalidating refresh token family", "error", err, "tokenID", tokenID, "duration", time.Since(start), "ctxErr", ctx.Err())
		return err
	}
	slog.Info("InvalidateRefreshTokenFamily completed", "tokenID", tokenID, "duration", time.Since(start))
	return nil
}

func (s *authService) Login(ctx context.Context, req models.LoginRequest) (models.AuthResponse, error) {
	userWithPassword, err := s.userRepo.GetUserByEmailWithPassword(ctx, req.Email)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return models.AuthResponse{}, errors.New("invalid credentials")
		}
		slog.Error("Database error during login", "error", err)
		return models.AuthResponse{}, errors.New("login failed")
	}

	if err := s.passwordService.VerifyPassword(userWithPassword.PasswordHash, req.Password); err != nil {
		slog.Error("Failed to verify password", "error", err)
		return models.AuthResponse{}, errors.New("invalid credentials")
	}

	token, err := s.jwtService.GenerateToken(userWithPassword.ID, userWithPassword.Email, *userWithPassword.Role)
	if err != nil {
		slog.Error("Failed to generate token", "error", err)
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
		return models.UserResponse{}, errors.New("invalid or expired token")
	}

	user, err := s.userRepo.GetUserByID(ctx, claims.UserID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return models.UserResponse{}, errors.New("user not found")
		}
		slog.Error("Database error during token verification", "error", err)
		return models.UserResponse{}, errors.New("verification failed")
	}

	return user, nil
}

func (s *authService) RequestPasswordReset(ctx context.Context, email string) (string, error) {
	// Find user by email
	user, err := s.userRepo.GetUserByEmail(ctx, email)
	if err != nil {
		if !errors.Is(err, pgx.ErrNoRows) {
			slog.Error("Database error checking user for password reset", "email", email, "error", err)
			return "", errors.New("failed to process request")
		}
		// Don't reveal whether email exists for security
		return "", nil
	}

	// Generate reset token
	resetToken, err := s.passwordService.GenerateResetToken()
	if err != nil {
		slog.Error("Failed to generate reset token", "error", err)
		return "", errors.New("failed to process request")
	}

	tokenHash := auth.ComputeDigest(resetToken)
	expiryMinutes := int32(s.resetExpiry / time.Minute)
	if expiryMinutes < 1 {
		expiryMinutes = 1
	}
	if err := s.passwordResetRepo.InvalidateTokensByUserID(ctx, user.ID); err != nil {
		slog.Error("Failed to invalidate existing password reset tokens", "userID", user.ID, "error", err)
		return "", errors.New("failed to process request")
	}
	if _, err := s.passwordResetRepo.CreateToken(ctx, user.ID, tokenHash, expiryMinutes); err != nil {
		slog.Error("Failed to store password reset token", "userID", user.ID, "error", err)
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
		slog.Error("Failed to send password reset email", "userID", user.ID, "email", user.Email, "error", err)
		return "", errors.New("failed to process request")
	}

	return resetToken, nil
}

func (s *authService) ResetPassword(ctx context.Context, token string, newPassword string) error {
	// Verify password strength
	if err := s.passwordService.VerifyPasswordStrength(newPassword); err != nil {
		return BadRequestError{Err: err}
	}

	tokenHash := auth.ComputeDigest(token)
	resetRecord, err := s.passwordResetRepo.GetToken(ctx, tokenHash)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return BadRequestError{Err: ErrInvalidPasswordResetToken}
		}
		slog.Error("Failed to look up password reset token", "error", err)
		return errors.New("failed to reset password")
	}

	// Hash new password
	hashedPassword, err := s.passwordService.HashPassword(newPassword)
	if err != nil {
		slog.Error("Failed to hash password", "error", err)
		return errors.New("failed to reset password")
	}

	if err := s.userRepo.UpdateUserPassword(ctx, resetRecord.UserID, hashedPassword); err != nil {
		slog.Error("Failed to update user password from reset token", "userID", resetRecord.UserID, "error", err)
		return errors.New("failed to reset password")
	}

	if err := s.passwordResetRepo.MarkTokenAsUsed(ctx, tokenHash); err != nil {
		slog.Error("Failed to mark password reset token as used", "userID", resetRecord.UserID, "error", err)
		return errors.New("failed to reset password")
	}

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
	// 1. Look up by Google ID
	user, err := s.userRepo.GetUserByGoogleID(ctx, googleID)
	if err == nil {
		token, err := s.jwtService.GenerateToken(user.ID, user.Email, *user.Role)
		if err != nil {
			slog.Error("Failed to generate token for Google user", "error", err)
			return models.AuthResponse{}, errors.New("login failed")
		}
		return models.AuthResponse{Token: token, User: user}, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		slog.Error("Database error looking up Google ID", "error", err)
		return models.AuthResponse{}, errors.New("login failed")
	}

	// 2. Create new OAuth user
	user, err = s.userRepo.CreateOAuthUser(ctx, email, firstName, lastName, googleID, emailVerified)
	if err != nil {
		slog.Error("Failed to create OAuth user", "error", err)
		return models.AuthResponse{}, errors.New("registration failed")
	}
	token, err := s.jwtService.GenerateToken(user.ID, user.Email, *user.Role)
	if err != nil {
		slog.Error("Failed to generate token for new OAuth user", "error", err)
		return models.AuthResponse{}, errors.New("registration failed")
	}
	return models.AuthResponse{Token: token, User: user}, nil
}

func (s *authService) GenerateAccessToken(ctx context.Context, user models.UserResponse) (models.AuthResponse, error) {
	token, err := s.jwtService.GenerateToken(user.ID, user.Email, *user.Role)
	if err != nil {
		slog.Error("Failed to generate access token", "error", err)
		return models.AuthResponse{}, errors.New("failed to generate access token")
	}
	return models.AuthResponse{
		Token: token,
		User:  user,
	}, nil
}
