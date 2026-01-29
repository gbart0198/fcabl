// Package service provides business logic for the application
package service

import (
	"context"
	"log/slog"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type UserService interface {
	ListUsers(ctx context.Context, includes []string) ([]repository.User, error)
	GetUserByID(ctx context.Context, userID int64) (repository.User, error)
	GetUserByEmail(ctx context.Context, email string) (repository.User, error)
	CreateUser(ctx context.Context, user models.CreateUserRequest) (int64, error)
	UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error
	PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error
	DeleteUser(ctx context.Context, userID int64) error
}

type userService struct {
	repo repository.UserRepository
}

func NewUserService(repo repository.UserRepository) UserService {
	return &userService{
		repo: repo,
	}
}

func (s *userService) ListUsers(ctx context.Context, includes []string) ([]repository.User, error) {
	// TODO: Implement includes
	return s.repo.ListUsers(ctx)
}

func (s *userService) GetUserByID(ctx context.Context, userID int64) (repository.User, error) {
	return s.repo.GetUserByID(ctx, userID)
}
func (s *userService) GetUserByEmail(ctx context.Context, email string) (repository.User, error) {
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
		if err := auth.VerifyPasswordStrength(*user.Password); err != nil {
			slog.Error("Password failed strength check", "error", err)
			return err
		}
		hashedPassword, err := auth.HashPassword(*user.Password)
		if err != nil {
			slog.Error("Failed to hash password", "error", err)
			return err
		}
		user.PasswordHash = &hashedPassword
	}
	return s.repo.PartialUpdateUser(ctx, userID, user)

}
func (s *userService) DeleteUser(ctx context.Context, userID int64) error {
	return s.repo.DeleteUser(ctx, userID)
}
