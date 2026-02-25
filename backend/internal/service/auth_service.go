package service

import (
	"context"
	"errors"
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
	GoogleLogin(ctx context.Context, googleID, email, firstName, lastName string) (models.AuthResponse, error)
}

type authService struct {
	userRepo         repository.UserRepository
	refreshTokenRepo repository.RefreshTokenRepository
	passwordService  auth.PasswordService
	jwtService       auth.JWTService
}

func NewAuthService(userRepo repository.UserRepository, refreshTokenRepo repository.RefreshTokenRepository,
	passwordService auth.PasswordService, jwtService auth.JWTService) AuthService {
	return &authService{
		userRepo:         userRepo,
		refreshTokenRepo: refreshTokenRepo,
		passwordService:  passwordService,
		jwtService:       jwtService,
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
		return models.AuthResponse{}, errors.New("password does not meet strength requirements")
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
		Role:        "normal", // TODO: Change this back to normal
	}

	user, err := s.userRepo.CreateUser(ctx, createReq, hashedPassword)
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
	if err := s.refreshTokenRepo.InvalidateRefreshTokenFamily(ctx, tokenID); err != nil {
		slog.Error("Database error invalidating refresh token family", "error", err)
		return err
	}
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
		// Don't reveal whether email exists for security
		return "", nil
	}

	// Generate reset token
	resetToken, err := s.passwordService.GenerateResetToken()
	if err != nil {
		slog.Error("Failed to generate reset token", "error", err)
		return "", errors.New("failed to process request")
	}

	// Note: We need a repository method to store the reset token
	// For now, return the token - the actual storage would need to be implemented
	slog.Info("Password reset requested", "email", email, "userId", user.ID, "token", resetToken)

	return resetToken, nil
}

func (s *authService) ResetPassword(ctx context.Context, token string, newPassword string) error {
	// Verify password strength
	if err := s.passwordService.VerifyPasswordStrength(newPassword); err != nil {
		return err
	}

	// Hash new password
	hashedPassword, err := s.passwordService.HashPassword(newPassword)
	if err != nil {
		slog.Error("Failed to hash password", "error", err)
		return errors.New("failed to reset password")
	}

	// Note: We need to:
	// 1. Get the token from DB to find user_id
	// 2. Update user password
	// 3. Mark token as used
	// This requires additional repository methods

	slog.Info("Password reset processed", "token", token, "hashedPasswordLength", len(hashedPassword))

	return errors.New("reset password not fully implemented - need token verification and user update")
}

// GoogleLogin finds or creates a user for a Google OAuth sign-in, then issues a JWT.
// Priority:
//  1. Existing account already linked to this googleID → issue token.
//  2. Existing email/password account with same email → link googleID, issue token.
//  3. No existing account → create OAuth user, issue token.
func (s *authService) GoogleLogin(ctx context.Context, googleID, email, firstName, lastName string) (models.AuthResponse, error) {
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

	// 2. Look up by email — link existing account
	user, err = s.userRepo.GetUserByEmail(ctx, email)
	if err == nil {
		if linkErr := s.userRepo.SetGoogleID(ctx, user.ID, googleID); linkErr != nil {
			slog.Error("Failed to link Google ID to existing account", "error", linkErr)
			// Non-fatal: we can still issue a token
		}
		token, err := s.jwtService.GenerateToken(user.ID, user.Email, *user.Role)
		if err != nil {
			slog.Error("Failed to generate token after linking Google ID", "error", err)
			return models.AuthResponse{}, errors.New("login failed")
		}
		return models.AuthResponse{Token: token, User: user}, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		slog.Error("Database error looking up email for Google login", "error", err)
		return models.AuthResponse{}, errors.New("login failed")
	}

	// 3. Create new OAuth user
	user, err = s.userRepo.CreateOAuthUser(ctx, email, firstName, lastName, googleID)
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
