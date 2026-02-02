// Package service provides business logic for the application
package service

import (
	"context"
	"errors"
	"log/slog"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type UserService interface {
	ListUsers(ctx context.Context, includes []string) ([]models.UserResponse, error)
	GetUserByID(ctx context.Context, userID int64) (models.UserDetailedResponse, error)
	GetUserByEmail(ctx context.Context, email string) (models.UserDetailedResponse, error)
	CreateUser(ctx context.Context, user models.CreateUserRequest) (models.UserDetailedResponse, error)
	UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error
	PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error
	DeleteUser(ctx context.Context, userID int64) error
}

type userService struct {
	repo            repository.UserRepository
	passwordService auth.PasswordService
}

func NewUserService(repo repository.UserRepository, passwordService auth.PasswordService) UserService {
	return &userService{
		repo:            repo,
		passwordService: passwordService,
	}
}

func (s *userService) ListUsers(ctx context.Context, includes []string) ([]models.UserResponse, error) {
	// TODO: Implement includes
	return s.repo.ListUsers(ctx)
}

func (s *userService) GetUserByID(ctx context.Context, userID int64) (models.UserDetailedResponse, error) {
	return s.repo.GetUserByID(ctx, userID)
}
func (s *userService) GetUserByEmail(ctx context.Context, email string) (models.UserDetailedResponse, error) {
	return s.repo.GetUserByEmail(ctx, email)
}
func (s *userService) CreateUser(ctx context.Context, user models.CreateUserRequest) (models.UserDetailedResponse, error) {
	if err := s.passwordService.VerifyPasswordStrength(user.Password); err != nil {
		return models.UserDetailedResponse{}, errors.New("password failed strength check")
	}

	hashedPassword, err := s.passwordService.HashPassword(user.Password)
	if err != nil {
		slog.Error(err.Error())
		return models.UserDetailedResponse{}, errors.New("failed to create user")
	}

	if hashedPassword == "" {
		return models.UserDetailedResponse{}, errors.New("failed to create user")
	}

	return s.repo.CreateUser(ctx, user, hashedPassword)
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
