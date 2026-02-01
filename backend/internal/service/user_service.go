// Package service provides business logic for the application
package service

import (
	"context"
	"log/slog"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type UserRepository interface {
	ListUsers(ctx context.Context) ([]models.UserResponse, error)
	GetUserByID(ctx context.Context, userID int64) (models.UserDetailedResponse, error)
	GetUserByEmail(ctx context.Context, email string) (models.UserDetailedResponse, error)
	GetUserByEmailWithPassword(ctx context.Context, email string) (repository.User, error)
	CreateUser(ctx context.Context, user models.CreateUserRequest) (int64, error)
	UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error
	PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error
	DeleteUser(ctx context.Context, userID int64) error
	UpdateUserPassword(ctx context.Context, userID int64, hashedPassword string) error
}

type UserService interface {
	ListUsers(ctx context.Context, includes []string) ([]models.UserResponse, error)
	GetUserByID(ctx context.Context, userID int64) (models.UserDetailedResponse, error)
	GetUserByEmail(ctx context.Context, email string) (models.UserDetailedResponse, error)
	CreateUser(ctx context.Context, user models.CreateUserRequest) (int64, error)
	UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error
	PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error
	DeleteUser(ctx context.Context, userID int64) error
}

type userService struct {
	repo            UserRepository
	passwordService auth.PasswordService
}

func NewUserService(repo UserRepository, passwordService auth.PasswordService) UserService {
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
func (s *userService) CreateUser(ctx context.Context, user models.CreateUserRequest) (int64, error) {
	return s.repo.CreateUser(ctx, user)
}
func (s *userService) UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error {
	return s.repo.UpdateUser(ctx, userID, user)
}
func (s *userService) PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error {
	if user.Password != nil {
		if err := s.passwordService.VerifyPasswordStrength(*user.Password); err != nil {
			slog.Error("Password failed strength check", "error", err)
			return err
		}
		hashedPassword, err := s.passwordService.HashPassword(*user.Password)
		if err != nil {
			slog.Error("Failed to hash password", "error", err)
			return err
		}
		user.PasswordHash = &hashedPassword
		user.Password = nil // Clear plain password after hashing
	}
	return s.repo.PartialUpdateUser(ctx, userID, user)

}
func (s *userService) DeleteUser(ctx context.Context, userID int64) error {
	return s.repo.DeleteUser(ctx, userID)
}
