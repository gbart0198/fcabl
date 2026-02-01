package service

import (
	"context"
	"errors"
	"log/slog"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/jackc/pgx/v5"
)

type AuthService interface {
	Register(ctx context.Context, req models.RegisterRequest) (models.AuthResponse, error)
	Login(ctx context.Context, req models.LoginRequest) (models.AuthResponse, error)
	VerifyToken(ctx context.Context, token string) (models.UserResponse, error)
	RequestPasswordReset(ctx context.Context, email string) (string, error)
	ResetPassword(ctx context.Context, token string, newPassword string) error
}

type authService struct {
	userRepo        UserRepository
	passwordService auth.PasswordService
	jwtService      auth.JWTService
	config          *config.Config
}

func NewAuthService(userRepo UserRepository, passwordService auth.PasswordService, jwtService auth.JWTService, cfg *config.Config) AuthService {
	return &authService{
		userRepo:        userRepo,
		passwordService: passwordService,
		jwtService:      jwtService,
		config:          cfg,
	}
}

func (s *authService) Register(ctx context.Context, req models.RegisterRequest) (models.AuthResponse, error) {
	// Check if user already exists
	_, err := s.userRepo.GetUserByEmail(ctx, req.Email)
	if err == nil {
		return models.AuthResponse{}, errors.New("email already registered")
	} else if !errors.Is(err, pgx.ErrNoRows) {
		slog.Error("Database error checking existing user", "error", err)
		return models.AuthResponse{}, errors.New("registration failed")
	}

	// Hash password
	hashedPassword, err := s.passwordService.HashPassword(req.Password)
	if err != nil {
		slog.Error("Failed to hash password", "error", err)
		return models.AuthResponse{}, errors.New("registration failed")
	}

	// Create user
	createReq := models.CreateUserRequest{
		Email:        req.Email,
		PhoneNumber:  req.PhoneNumber,
		PasswordHash: hashedPassword,
		FirstName:    req.FirstName,
		LastName:     req.LastName,
		Role:         "user",
	}

	userID, err := s.userRepo.CreateUser(ctx, createReq)
	if err != nil {
		slog.Error("Failed to create user", "error", err)
		return models.AuthResponse{}, errors.New("registration failed")
	}

	// Fetch created user
	user, err := s.userRepo.GetUserByID(ctx, userID)
	if err != nil {
		slog.Error("Failed to fetch created user", "error", err)
		return models.AuthResponse{}, errors.New("registration failed")
	}

	// Generate JWT token
	token, err := s.jwtService.GenerateToken(user.ID, user.Email, *user.Role)
	if err != nil {
		slog.Error("Failed to generate token", "error", err)
		return models.AuthResponse{}, errors.New("registration failed")
	}

	return models.AuthResponse{
		Token: token,
		User:  toUserResponse(user),
	}, nil
}

func (s *authService) Login(ctx context.Context, req models.LoginRequest) (models.AuthResponse, error) {
	// Get user with password hash for verification
	userWithPassword, err := s.userRepo.GetUserByEmailWithPassword(ctx, req.Email)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return models.AuthResponse{}, errors.New("invalid credentials")
		}
		slog.Error("Database error during login", "error", err)
		return models.AuthResponse{}, errors.New("login failed")
	}

	// Verify password
	if err := s.passwordService.VerifyPassword(userWithPassword.PasswordHash, req.Password); err != nil {
		slog.Error("Failed to verify password", "error", err)
		return models.AuthResponse{}, errors.New("invalid credentials")
	}

	// Generate JWT token
	token, err := s.jwtService.GenerateToken(userWithPassword.ID, userWithPassword.Email, userWithPassword.Role)
	if err != nil {
		slog.Error("Failed to generate token", "error", err)
		return models.AuthResponse{}, errors.New("login failed")
	}

	return models.AuthResponse{
		Token: token,
		User: models.UserResponse{
			ID:        userWithPassword.ID,
			Email:     userWithPassword.Email,
			FirstName: userWithPassword.FirstName,
			LastName:  userWithPassword.LastName,
			Role:      &userWithPassword.Role,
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

	return toUserResponse(user), nil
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

func toUserResponse(user models.UserDetailedResponse) models.UserResponse {
	return models.UserResponse{
		ID:        user.ID,
		Email:     user.Email,
		FirstName: user.FirstName,
		LastName:  user.LastName,
		Role:      user.Role,
	}
}
