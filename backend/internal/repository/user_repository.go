package repository

import (
	"context"
	"time"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/jackc/pgx/v5/pgtype"
)

type UserRepository interface {
	ListUsers(ctx context.Context) ([]models.UserResponse, error)
	GetUserByID(ctx context.Context, userID int64) (models.UserDetailedResponse, error)
	GetUserByEmail(ctx context.Context, email string) (models.UserDetailedResponse, error)
	CreateUser(ctx context.Context, user models.CreateUserRequest) (int64, error)
	UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error
	PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error
	DeleteUser(ctx context.Context, userID int64) error
}

type userRepository struct {
	queries *Queries
}

func NewUserRepository(queries *Queries) UserRepository {
	return &userRepository{
		queries: queries,
	}
}

func (r *userRepository) ListUsers(ctx context.Context) ([]models.UserResponse, error) {
	userRows, err := r.queries.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	users := make([]models.UserResponse, len(userRows))
	for i, userRow := range userRows {
		users[i] = rowToUserResponse(&userRow)
	}
	return users, nil
}

func (r *userRepository) GetUserByID(ctx context.Context, userID int64) (models.UserDetailedResponse, error) {
	userRow, err := r.queries.GetUserById(ctx, userID)
	if err != nil {
		return models.UserDetailedResponse{}, err
	}

	return rowToUserDetailedResponse(&userRow), nil
}

func (r *userRepository) GetUserByEmail(ctx context.Context, email string) (models.UserDetailedResponse, error) {
	userRow, err := r.queries.GetUserByEmail(ctx, email)
	if err != nil {
		return models.UserDetailedResponse{}, err
	}

	return rowToUserDetailedResponseFromEmail(&userRow), nil
}

func (r *userRepository) CreateUser(ctx context.Context, user models.CreateUserRequest) (int64, error) {
	userID, err := r.queries.CreateUser(ctx, CreateUserParams{
		Email:        user.Email,
		FirstName:    user.FirstName,
		LastName:     user.LastName,
		Role:         user.Role,
		PasswordHash: user.PasswordHash,
		PhoneNumber:  user.PhoneNumber,
	})

	if err != nil {
		return 0, err
	}
	return userID, nil
}

func (r *userRepository) UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error {
	return r.queries.UpdateUser(ctx, UpdateUserParams{
		Email:       user.Email,
		PhoneNumber: user.PhoneNumber,
		FirstName:   user.FirstName,
		LastName:    user.LastName,
		Role:        user.Role,
		ID:          userID,
	})
}

func (r *userRepository) PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error {
	return r.queries.UpdateUserDynamic(ctx, UpdateUserDynamicParams{
		ID:           userID,
		Email:        toText(user.Email),
		FirstName:    toText(user.FirstName),
		LastName:     toText(user.LastName),
		PhoneNumber:  toText(user.PhoneNumber),
		Role:         toText(user.Role),
		PasswordHash: toText(user.PasswordHash),
	})

}

func (r *userRepository) DeleteUser(ctx context.Context, userID int64) error {
	return r.queries.DeleteUser(ctx, userID)
}

func rowToUserResponse(u *ListUsersRow) models.UserResponse {
	return models.UserResponse{
		ID:        u.ID,
		Email:     u.Email,
		FirstName: u.FirstName,
		LastName:  u.LastName,
		Role:      stringPtr(u.Role),
	}
}

func rowToUserDetailedResponse(u *GetUserByIdRow) models.UserDetailedResponse {
	return models.UserDetailedResponse{
		ID:          u.ID,
		Email:       u.Email,
		PhoneNumber: stringPtr(u.PhoneNumber),
		FirstName:   u.FirstName,
		LastName:    u.LastName,
		Role:        stringPtr(u.Role),
		CreatedAt:   pgTimestampToTimePtr(u.CreatedAt),
		UpdatedAt:   pgTimestampToTimePtr(u.UpdatedAt),
	}
}

func rowToUserDetailedResponseFromEmail(u *GetUserByEmailRow) models.UserDetailedResponse {
	return models.UserDetailedResponse{
		ID:          u.ID,
		Email:       u.Email,
		PhoneNumber: stringPtr(u.PhoneNumber),
		FirstName:   u.FirstName,
		LastName:    u.LastName,
		Role:        stringPtr(u.Role),
		CreatedAt:   pgTimestampToTimePtr(u.CreatedAt),
		UpdatedAt:   pgTimestampToTimePtr(u.UpdatedAt),
	}
}

func toText(s *string) pgtype.Text {
	if s == nil {
		return pgtype.Text{Valid: false}
	}
	return pgtype.Text{String: *s, Valid: true}
}

func stringPtr(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}

func pgTimestampToTimePtr(ts pgtype.Timestamp) *time.Time {
	if !ts.Valid {
		return nil
	}
	t := ts.Time
	return &t
}
