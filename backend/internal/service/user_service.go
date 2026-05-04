// Package service provides business logic for the application
package service

import (
	"context"
	"log/slog"
	"strings"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gbart/fcabl-api/internal/repository"
)

type UserService interface {
	ListUsers(ctx context.Context) ([]models.UserResponse, error)
	ListUsersSimple(ctx context.Context) ([]models.UserResponse, error)
	GetUserByID(ctx context.Context, userID int64) (models.UserResponse, error)
	GetUserByEmail(ctx context.Context, email string) (models.UserResponse, error)
	CreateUser(ctx context.Context, user models.CreateUserRequest) (models.UserResponse, error)
	UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error
	PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error
	DeleteUser(ctx context.Context, userID int64) error
}

type userService struct {
	repo            repository.UserRepository
	passwordService auth.PasswordService
	config          *config.Config
}

func NewUserService(repo repository.UserRepository, passwordService auth.PasswordService, cfg *config.Config) UserService {
	return &userService{
		repo:            repo,
		passwordService: passwordService,
		config:          cfg,
	}
}

func (s *userService) ListUsers(ctx context.Context) ([]models.UserResponse, error) {
	return s.repo.ListUsers(ctx)
}

func (s *userService) ListUsersSimple(ctx context.Context) ([]models.UserResponse, error) {
	return s.repo.ListUsersSimple(ctx)
}

func (s *userService) GetUserByID(ctx context.Context, userID int64) (models.UserResponse, error) {
	return s.repo.GetUserByID(ctx, userID)
}
func (s *userService) GetUserByEmail(ctx context.Context, email string) (models.UserResponse, error) {
	email = strings.ToLower(email) // normalize email to lowercase
	return s.repo.GetUserByEmail(ctx, email)
}

func (s *userService) CreateUser(ctx context.Context, user models.CreateUserRequest) (models.UserResponse, error) {
	if err := s.passwordService.VerifyPasswordStrength(user.Password); err != nil {
		return models.UserResponse{}, err
	}

	hashedPassword, err := s.passwordService.HashPassword(user.Password)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to hash password during user creation",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return models.UserResponse{}, err
	}

	user.Email = strings.ToLower(user.Email) // normalize email to lowercase

	return s.repo.CreateUser(ctx, user, hashedPassword, int32(s.config.PlayerFee))
}
func (s *userService) UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error {
	return s.repo.UpdateUser(ctx, userID, user)
}

func (s *userService) PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error {
	return s.repo.PartialUpdateUser(ctx, userID, user)

}
func (s *userService) DeleteUser(ctx context.Context, userID int64) error {
	return s.repo.DeleteUser(ctx, userID)
}
