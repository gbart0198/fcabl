package repository

import (
	"context"
	"log/slog"
	"time"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/jackc/pgx/v5/pgtype"
)

type UserRepository interface {
	ListUsers(ctx context.Context) ([]models.UserResponse, error)
	ListUsersSimple(ctx context.Context) ([]models.UserResponse, error)
	GetUserByID(ctx context.Context, userID int64) (models.UserResponse, error)
	GetUserByEmail(ctx context.Context, email string) (models.UserResponse, error)
	GetUserByEmailWithPassword(ctx context.Context, email string) (models.UserWithPasswordResponse, error)
	CreateUser(ctx context.Context, user models.CreateUserRequest, hashedPassword string, playerFee int32) (models.UserResponse, error)
	UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error
	PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error
	DeleteUser(ctx context.Context, userID int64) error
	UpdateUserPassword(ctx context.Context, userID int64, hashedPassword string) error

	// OAuth methods --------
	GetUserByGoogleID(ctx context.Context, googleID string) (models.UserResponse, error)
	CreateOAuthUser(ctx context.Context, email, firstName, lastName, googleID string, emailVerified bool) (models.UserResponse, error)
	SetGoogleID(ctx context.Context, userID int64, googleID string) error
}

type userRepository struct {
	queries *Queries
}

func NewUserRepository(queries *Queries) UserRepository {
	return &userRepository{
		queries: queries,
	}
}

func (r *userRepository) logErr(operation string, err error) error {
	slog.Error(operation, "error", err)
	return err
}

func (r *userRepository) ListUsers(ctx context.Context) ([]models.UserResponse, error) {
	userRows, err := r.queries.ListUsers(ctx)
	if err != nil {
		return nil, r.logErr("Failed to list users", err)
	}
	users := make([]models.UserResponse, len(userRows))
	for i, userRow := range userRows {
		users[i] = userRow.toUserResponse()
	}
	return users, nil
}

func (r *userRepository) ListUsersSimple(ctx context.Context) ([]models.UserResponse, error) {
	userRows, err := r.queries.ListUsersSimple(ctx)
	if err != nil {
		return nil, r.logErr("Failed to list users (simple)", err)
	}
	users := make([]models.UserResponse, len(userRows))
	for i, userRow := range userRows {
		users[i] = userRow.toUserResponse()
	}
	return users, nil
}

func (r *userRepository) GetUserByID(ctx context.Context, userID int64) (models.UserResponse, error) {
	userRow, err := r.queries.GetUserById(ctx, userID)
	if err != nil {
		return models.UserResponse{}, r.logErr("Failed to get user by ID", err)
	}

	return userRow.toUserDetailedResponse(), nil
}

func (r *userRepository) GetUserByEmail(ctx context.Context, email string) (models.UserResponse, error) {
	userRow, err := r.queries.GetUserByEmail(ctx, email)
	if err != nil {
		return models.UserResponse{}, r.logErr("Failed to get user by email", err)
	}

	return userRow.toUserDetailedResponse(), nil
}

func (r *userRepository) GetUserByEmailWithPassword(ctx context.Context, email string) (models.UserWithPasswordResponse, error) {
	userRow, err := r.queries.GetUserByEmailWithPassword(ctx, email)
	if err != nil {
		return models.UserWithPasswordResponse{}, r.logErr("Failed to get user by email with password", err)
	}

	return userRow.toUserWithPasswordResponse(), nil
}

func (r *userRepository) CreateUser(ctx context.Context, user models.CreateUserRequest, hashedPassword string, playerFee int32) (models.UserResponse, error) {
	newUser, err := r.queries.CreateUser(ctx, CreateUserParams{
		Email:        user.Email,
		FirstName:    user.FirstName,
		LastName:     user.LastName,
		Role:         user.Role,
		PasswordHash: pgtype.Text{String: hashedPassword, Valid: true},
		PhoneNumber:  pgtype.Text{String: user.PhoneNumber, Valid: true},
		FeeRemainder: playerFee,
	})
	if err != nil {
		return models.UserResponse{}, r.logErr("Failed to create user", err)
	}
	return newUser.toUserDetailedResponse(), nil
}

func (r *userRepository) UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error {
	return r.queries.UpdateUser(ctx, UpdateUserParams{
		Email:       user.Email,
		PhoneNumber: pgtype.Text{String: user.PhoneNumber, Valid: user.PhoneNumber != ""},
		FirstName:   user.FirstName,
		LastName:    user.LastName,
		Role:        user.Role,
		ID:          userID,
	})
}

func (r *userRepository) PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error {
	teamID, teamIDSet := toPgInt8Nullable(user.TeamID)

	// When TeamID is explicitly null, clear it with a dedicated query because
	// COALESCE in UpdateUserDynamic would silently ignore a NULL argument.
	if teamIDSet && !teamID.Valid {
		if err := r.queries.ClearUserTeamID(ctx, userID); err != nil {
			return r.logErr("Failed to clear user team ID", err)
		}
	}

	return r.queries.UpdateUserDynamic(ctx, UpdateUserDynamicParams{
		ID:           userID,
		FirstName:    toText(user.FirstName),
		LastName:     toText(user.LastName),
		PhoneNumber:  toText(user.PhoneNumber),
		TeamID:       teamID,
		JerseyNumber: toPgInt4(user.JerseyNumber),
	})
}

func (r *userRepository) DeleteUser(ctx context.Context, userID int64) error {
	return r.queries.DeleteUser(ctx, userID)
}

func (r *userRepository) UpdateUserPassword(ctx context.Context, userID int64, hashedPassword string) error {
	return r.queries.UpdateUserPassword(ctx, UpdateUserPasswordParams{
		ID:           userID,
		PasswordHash: pgtype.Text{String: hashedPassword, Valid: true},
	})
}

// GetUserByGoogleID looks up a user by their Google OAuth sub identifier.
func (r *userRepository) GetUserByGoogleID(ctx context.Context, googleID string) (models.UserResponse, error) {
	userRow, err := r.queries.GetUserByGoogleID(ctx, pgtype.Text{String: googleID, Valid: true})
	if err != nil {
		return models.UserResponse{}, err
	}
	return userRow.toUserDetailedResponse(), nil
}

// CreateOAuthUser creates a new user record for a Google OAuth sign-in (no password, no phone).
func (r *userRepository) CreateOAuthUser(ctx context.Context, email, firstName, lastName, googleID string, emailVerified bool) (models.UserResponse, error) {
	userRow, err := r.queries.CreateOAuthUser(ctx, CreateOAuthUserParams{
		Email:         email,
		FirstName:     firstName,
		LastName:      lastName,
		GoogleID:      pgtype.Text{String: googleID, Valid: true},
		EmailVerified: emailVerified,
	})
	if err != nil {
		return models.UserResponse{}, r.logErr("Failed to create OAuth user", err)
	}
	return userRow.toUserDetailedResponse(), nil
}

// SetGoogleID links an existing email/password account to a Google identity.
func (r *userRepository) SetGoogleID(ctx context.Context, userID int64, googleID string) error {
	return r.queries.SetGoogleID(ctx, SetGoogleIDParams{
		GoogleID: pgtype.Text{String: googleID, Valid: true},
		ID:       userID,
	})
}

func timePtrOrNow(t *time.Time) time.Time {
	if t != nil {
		return *t
	}
	return time.Now()
}

func (u *ListUsersSimpleRow) toUserResponse() models.UserResponse {
	return models.UserResponse{
		ID:           u.ID,
		FirstName:    u.FirstName,
		LastName:     u.LastName,
		JerseyNumber: int4Ptr(u.JerseyNumber),
		TeamID:       int8Ptr(u.TeamID),
	}
}

func (u *ListUsersRow) toUserResponse() models.UserResponse {
	return models.UserResponse{
		ID:            u.ID,
		Email:         u.Email,
		FirstName:     u.FirstName,
		LastName:      u.LastName,
		EmailVerified: u.EmailVerified,
		PhoneNumber:   textPtr(u.PhoneNumber),
		Role:          stringPtr(u.Role),
		TeamID:        int8Ptr(u.TeamID),
		FeeRemainder:  &u.FeeRemainder,
		JerseyNumber:  int4Ptr(u.JerseyNumber),
		CreatedAt:     pgTimestampToTimePtr(u.CreatedAt),
		UpdatedAt:     pgTimestampToTimePtr(u.UpdatedAt),
	}
}

func (u *GetUserByIdRow) toUserDetailedResponse() models.UserResponse {
	return models.UserResponse{
		ID:            u.ID,
		Email:         u.Email,
		PhoneNumber:   textPtr(u.PhoneNumber),
		FirstName:     u.FirstName,
		LastName:      u.LastName,
		EmailVerified: u.EmailVerified,
		Role:          stringPtr(u.Role),
		CreatedAt:     pgTimestampToTimePtr(u.CreatedAt),
		UpdatedAt:     pgTimestampToTimePtr(u.UpdatedAt),
		TeamID:        int8Ptr(u.TeamID),
		JerseyNumber:  int4Ptr(u.JerseyNumber),
		FeeRemainder:  &u.FeeRemainder,
	}
}

func (u *GetUserByEmailRow) toUserDetailedResponse() models.UserResponse {
	return models.UserResponse{
		ID:            u.ID,
		Email:         u.Email,
		PhoneNumber:   textPtr(u.PhoneNumber),
		FirstName:     u.FirstName,
		EmailVerified: u.EmailVerified,
		LastName:      u.LastName,
		Role:          stringPtr(u.Role),
		CreatedAt:     pgTimestampToTimePtr(u.CreatedAt),
		UpdatedAt:     pgTimestampToTimePtr(u.UpdatedAt),
	}
}

func (u *GetUserByGoogleIDRow) toUserDetailedResponse() models.UserResponse {
	return models.UserResponse{
		ID:            u.ID,
		Email:         u.Email,
		PhoneNumber:   textPtr(u.PhoneNumber),
		FirstName:     u.FirstName,
		EmailVerified: u.EmailVerified,
		LastName:      u.LastName,
		Role:          stringPtr(u.Role),
		CreatedAt:     pgTimestampToTimePtr(u.CreatedAt),
		UpdatedAt:     pgTimestampToTimePtr(u.UpdatedAt),
	}
}

func (u *CreateOAuthUserRow) toUserDetailedResponse() models.UserResponse {
	return models.UserResponse{
		ID:            u.ID,
		Email:         u.Email,
		PhoneNumber:   textPtr(u.PhoneNumber),
		FirstName:     u.FirstName,
		LastName:      u.LastName,
		EmailVerified: u.EmailVerified,
		Role:          stringPtr(u.Role),
		CreatedAt:     pgTimestampToTimePtr(u.CreatedAt),
		UpdatedAt:     pgTimestampToTimePtr(u.UpdatedAt),
	}
}

func (u *User) toUserDetailedResponse() models.UserResponse {
	return models.UserResponse{
		ID:            u.ID,
		Email:         u.Email,
		PhoneNumber:   textPtr(u.PhoneNumber),
		FirstName:     u.FirstName,
		LastName:      u.LastName,
		EmailVerified: u.EmailVerified,
		Role:          stringPtr(u.Role),
		CreatedAt:     pgTimestampToTimePtr(u.CreatedAt),
		UpdatedAt:     pgTimestampToTimePtr(u.UpdatedAt),
	}
}

func (u *GetUserByEmailWithPasswordRow) toUserWithPasswordResponse() models.UserWithPasswordResponse {
	return models.UserWithPasswordResponse{
		ID:            u.ID,
		Email:         u.Email,
		PhoneNumber:   textPtr(u.PhoneNumber),
		FirstName:     u.FirstName,
		LastName:      u.LastName,
		EmailVerified: u.EmailVerified,
		Role:          stringPtr(u.Role),
		CreatedAt:     pgTimestampToTimePtr(u.CreatedAt),
		UpdatedAt:     pgTimestampToTimePtr(u.UpdatedAt),
		PasswordHash:  u.PasswordHash.String,
	}
}
