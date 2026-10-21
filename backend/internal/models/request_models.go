// Package models provides structs to be used for API request binding and validation.
package models

import (
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

type CreateUserRequest struct {
	Email       string `json:"email" binding:"required,email" example:"john.doe@example.com"`
	PhoneNumber string `json:"phoneNumber" binding:"required,e164" example:"+1234567890"`
	FirstName   string `json:"firstName" binding:"required,min=1" example:"John"`
	LastName    string `json:"lastName" binding:"required,min=1" example:"Doe"`
	Role        string `json:"role" binding:"required,oneofci=admin user" example:"user"`
	Password    string `json:"password" binding:"required,min=1" example:"password123"`
}

type PartialUpdateUserRequest struct {
	PhoneNumber  *string         `json:"phoneNumber,omitempty" binding:"omitempty,e164" example:"+1234567890"`
	FirstName    *string         `json:"firstName,omitempty" binding:"omitempty,min=1" example:"John"`
	LastName     *string         `json:"lastName,omitempty" binding:"omitempty,min=1" example:"Doe"`
	TeamID       Nullable[int64] `json:"teamId"`
	JerseyNumber *int32          `json:"jerseyNumber,omitempty" binding:"omitempty,gte=0" example:"10"`
}

type UpdateUserRequest struct {
	Email        string `json:"email" binding:"required,email" example:"john.doe@example.com"`
	PhoneNumber  string `json:"phoneNumber" binding:"required,e164" example:"+1234567890"`
	FirstName    string `json:"firstName" binding:"required,min=1" example:"John"`
	LastName     string `json:"lastName" binding:"required,min=1" example:"Doe"`
	Role         string `json:"role" binding:"required,oneofci=admin user" example:"user"`
	TeamID       *int64 `json:"teamId,omitempty" binding:"omitempty,gt=0" example:"1"`
	JerseyNumber *int32 `json:"jerseyNumber,omitempty" binding:"omitempty,gte=0" example:"10"`
	FeeRemainder *int32 `json:"feeRemainder,omitempty" binding:"omitempty,gte=0" example:"50"`
}

type UpdateUserPasswordRequest struct {
	Password string `json:"password" binding:"required,min=1" example:"newpassword123"`
}

// Game request models
type CreateGameWithoutScoreRequest struct {
	HomeTeamID int64            `json:"homeTeamId" binding:"required"`
	AwayTeamID int64            `json:"awayTeamId" binding:"required"`
	GameTime   pgtype.Timestamp `json:"gameTime" binding:"required"`
	IsPlayoff  bool             `json:"isPlayoff"`
}

type CreateGameWithScoreRequest struct {
	HomeTeamID *int64     `json:"homeTeamId" binding:"required,gt=0"`
	AwayTeamID *int64     `json:"awayTeamId" binding:"required,gt=0"`
	GameTime   *time.Time `json:"gameTime" binding:"required"`
	HomeScore  *int32     `json:"homeScore" binding:"required,gte=0"`
	AwayScore  *int32     `json:"awayScore" binding:"required,gte=0"`
	IsPlayoff  bool       `json:"isPlayoff"`
}

type PartialUpdateGameRequest struct {
	HomeTeamID *int64     `json:"homeTeamId,omitempty" binding:"omitempty,gt=0"`
	AwayTeamID *int64     `json:"awayTeamId,omitempty" binding:"omitempty,gt=0"`
	GameTime   *time.Time `json:"gameTime,omitempty" binding:"omitempty"`
	HomeScore  *int32     `json:"homeScore,omitempty" binding:"omitempty,gte=0"`
	AwayScore  *int32     `json:"awayScore,omitempty" binding:"omitempty,gte=0"`
	Status     *string    `json:"status,omitempty" binding:"omitempty,oneofci=completed scheduled in_progress"`
	IsPlayoff  *bool      `json:"isPlayoff,omitempty" binding:"omitempty"`
}

type UpdateGameRequest struct {
	HomeTeamID *int64     `json:"homeTeamId" binding:"required,gt=0"`
	AwayTeamID *int64     `json:"awayTeamId" binding:"required,gt=0"`
	GameTime   *time.Time `json:"gameTime" binding:"required"`
	HomeScore  *int32     `json:"homeScore" binding:"required,gte=0"`
	AwayScore  *int32     `json:"awayScore" binding:"required,gte=0"`
	Status     *string    `json:"status" binding:"required,oneofci=completed scheduled in_progress"`
	IsPlayoff  *bool      `json:"isPlayoff,omitempty" binding:"omitempty"`
}

type UpdateGameTimeRequest struct {
	ID       int64            `json:"id" binding:"required"`
	GameTime pgtype.Timestamp `json:"gameTime" binding:"required"`
}

type UpdateGameScoreAndStatusRequest struct {
	ID        int64  `json:"id" binding:"required"`
	HomeScore int32  `json:"homeScore" binding:"required"`
	AwayScore int32  `json:"awayScore" binding:"required"`
	Status    string `json:"status" binding:"required"`
}

// Payment request models

type CreatePaymentRequest struct {
	UserID   int64  `json:"userId" binding:"required"`
	StripeID string `json:"stripeId" binding:"required"`
	Amount   int32  `json:"amount" binding:"required"`
	Tax      int32  `json:"-"`
	Status   string `json:"status" binding:"required"`
}

type UpdatePaymentStatusRequest struct {
	ID     int64  `json:"id" binding:"required"`
	Status string `json:"status" binding:"required"`
}

type CreateCheckoutSessionRequest struct {
	IdempotencyKey string `json:"idempotencyKey" binding:"required,min=1"`
	Amount         int32  `json:"amount" binding:"required,gt=0"`
}

type CreateTeamRequest struct {
	Name string `json:"name" binding:"required"`
}

type UpdateTeamRequest struct {
	Name string `json:"name" binding:"required"`
}

type PartialUpdateTeamRequest struct {
	Name *string `json:"name,omitempty" binding:"omitempty,required"`
}

type TeamWithPlayers struct {
	ID            int64            `json:"id"`
	Name          string           `json:"name"`
	Wins          int32            `json:"wins"`
	Losses        int32            `json:"losses"`
	Draws         int32            `json:"draws"`
	PointsFor     int32            `json:"pointsFor"`
	PointsAgainst int32            `json:"pointsAgainst"`
	CreatedAt     pgtype.Timestamp `json:"createdAt"`
	UpdatedAt     pgtype.Timestamp `json:"updatedAt"`
	Players       []UserResponse   `json:"players"`
}

type GameOptionsParams struct {
	Includes string `json:"includes"`
}

// GameDetail request models

type CreateGameDetailRequest struct {
	GameID int64  `json:"gameId" binding:"required,gt=0"`
	UserID int64  `json:"userId" binding:"required,gt=0"`
	Score  *int32 `json:"score" binding:"required,gt=0"` // making a pointer because 0 is a valid value.
}

type UpdateGameDetailScoreRequest struct {
	GameID int64  `json:"gameId" binding:"required,gt=0"`
	UserID int64  `json:"userId" binding:"required,gt=0"`
	Score  *int32 `json:"score" binding:"required,gt=0"` // making a pointer because 0 is a valid value.
}

// Auth request models

type RegisterRequest struct {
	FirstName   string `json:"firstName" binding:"required,min=2"`
	LastName    string `json:"lastName" binding:"required,min=2"`
	Email       string `json:"email" binding:"required,email"`
	PhoneNumber string `json:"phoneNumber" binding:"required"`
	Password    string `json:"password" binding:"required,min=8"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type VerifyTokenRequest struct {
	Token string `json:"token" binding:"required"`
}

type RequestPasswordResetRequest struct {
	Email string `json:"email" binding:"required,email"`
}

type ResetPasswordRequest struct {
	Token    string `json:"token" binding:"required"`
	Password string `json:"password" binding:"required,min=8"`
}

type VerifyEmailRequest struct {
	Token string `json:"token" binding:"required"`
}

type ResendVerificationRequest struct {
	UserID int64  `json:"userId" binding:"required,gt=0"`
	Email  string `json:"email" binding:"required,email"`
}

// Helper functions removed - GameDetailResource is now the single superset struct
