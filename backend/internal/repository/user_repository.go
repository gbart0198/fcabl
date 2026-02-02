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
	GetUserByEmailWithPassword(ctx context.Context, email string) (models.UserWithPassword, error)
	CreateUser(ctx context.Context, user models.CreateUserRequest, hashedPassword string) (models.UserDetailedResponse, error)
	UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error
	PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error
	DeleteUser(ctx context.Context, userID int64) error
	UpdateUserPassword(ctx context.Context, userID int64, hashedPassword string) error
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
		users[i] = userRow.toUserResponse()
	}
	return users, nil
}

func (r *userRepository) GetUserByID(ctx context.Context, userID int64) (models.UserDetailedResponse, error) {
	userRow, err := r.queries.GetUserById(ctx, userID)
	if err != nil {
		return models.UserDetailedResponse{}, err
	}

	return userRow.toUserDetailedResponse(), nil
}

func (r *userRepository) GetUserByEmail(ctx context.Context, email string) (models.UserDetailedResponse, error) {
	userRow, err := r.queries.GetUserByEmail(ctx, email)
	if err != nil {
		return models.UserDetailedResponse{}, err
	}

	return userRow.toUserDetailedResponse(), nil
}

func (r *userRepository) GetUserByEmailWithPassword(ctx context.Context, email string) (models.UserWithPassword, error) {
	userRow, err := r.queries.GetUserByEmailWithPassword(ctx, email)
	if err != nil {
		return models.UserWithPassword{}, err
	}

	return userRow.toUserWithPasswordResponse(), nil
}

func (r *userRepository) CreateUser(ctx context.Context, user models.CreateUserRequest, hashedPassword string) (models.UserDetailedResponse, error) {
	newUser, err := r.queries.CreateUser(ctx, CreateUserParams{
		Email:        user.Email,
		FirstName:    user.FirstName,
		LastName:     user.LastName,
		Role:         user.Role,
		PasswordHash: hashedPassword,
		PhoneNumber:  user.PhoneNumber,
	})

	if err != nil {
		return models.UserDetailedResponse{}, err
	}
	return newUser.toUserDetailedResponse(), nil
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
		ID:          userID,
		Email:       toText(user.Email),
		FirstName:   toText(user.FirstName),
		LastName:    toText(user.LastName),
		PhoneNumber: toText(user.PhoneNumber),
		Role:        toText(user.Role),
	})

}

func (r *userRepository) DeleteUser(ctx context.Context, userID int64) error {
	return r.queries.DeleteUser(ctx, userID)
}

func (r *userRepository) UpdateUserPassword(ctx context.Context, userID int64, hashedPassword string) error {
	return r.queries.UpdateUserPassword(ctx, UpdateUserPasswordParams{
		ID:           userID,
		PasswordHash: hashedPassword,
		UpdatedAt:    pgtype.Timestamp{Valid: true, Time: timePtrOrNow(nil)},
	})
}

func timePtrOrNow(t *time.Time) time.Time {
	if t != nil {
		return *t
	}
	return time.Now()
}

func (u *ListUsersRow) toUserResponse() models.UserResponse {
	return models.UserResponse{
		ID:        u.ID,
		Email:     u.Email,
		FirstName: u.FirstName,
		LastName:  u.LastName,
		Role:      stringPtr(u.Role),
	}
}

func (u *GetUserByIdRow) toUserDetailedResponse() models.UserDetailedResponse {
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

func (u *GetUserByEmailRow) toUserDetailedResponse() models.UserDetailedResponse {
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

func (u *User) toUserDetailedResponse() models.UserDetailedResponse {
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

func (u *User) toUserWithPasswordResponse() models.UserWithPassword {
	return models.UserWithPassword{
		ID:           u.ID,
		Email:        u.Email,
		PhoneNumber:  stringPtr(u.PhoneNumber),
		FirstName:    u.FirstName,
		LastName:     u.LastName,
		Role:         stringPtr(u.Role),
		CreatedAt:    pgTimestampToTimePtr(u.CreatedAt),
		UpdatedAt:    pgTimestampToTimePtr(u.UpdatedAt),
		PasswordHash: u.PasswordHash,
	}
}
