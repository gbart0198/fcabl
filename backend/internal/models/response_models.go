// Package models contains API response models.
package models

import (
	"time"
)

type UserResponse struct {
	ID            int64      `json:"id" example:"1"`
	Email         string     `json:"email" example:"john.doe@example.com"`
	PhoneNumber   *string    `json:"phoneNumber,omitempty" example:"+1234567890"`
	FirstName     string     `json:"firstName" example:"John"`
	LastName      string     `json:"lastName" example:"Doe"`
	EmailVerified bool       `json:"emailVerified" example:"true"`
	Role          *string    `json:"role,omitempty" example:"admin"`
	TeamID        *int64     `json:"teamId,omitempty"`
	TeamName      *string    `json:"teamName,omitempty"`
	JerseyNumber  *int32     `json:"jerseyNumber,omitempty"`
	FeeRemainder  *int32     `json:"feeRemainder,omitempty"`
	CreatedAt     *time.Time `json:"createdAt,omitempty" example:"2024-01-15T10:30:00Z"`
	UpdatedAt     *time.Time `json:"updatedAt,omitempty" example:"2024-01-15T10:30:00Z"`
}

// UserWithPasswordResponse is kept for internal usage where the password hash is required.
type UserWithPasswordResponse struct {
	ID            int64      `json:"id"`
	Email         string     `json:"email"`
	PhoneNumber   *string    `json:"phoneNumber,omitempty"`
	FirstName     string     `json:"firstName"`
	LastName      string     `json:"lastName"`
	EmailVerified bool       `json:"emailVerified"`
	Role          *string    `json:"role,omitempty"`
	CreatedAt     *time.Time `json:"createdAt,omitempty"`
	UpdatedAt     *time.Time `json:"updatedAt,omitempty"`
	PasswordHash  string
}

type TeamResponse struct {
	ID        int64          `json:"id"`
	Name      string         `json:"name"`
	CreatedAt *time.Time     `json:"createdAt,omitempty"`
	UpdatedAt *time.Time     `json:"updatedAt,omitempty"`
	Players   []UserResponse `json:"players,omitempty"`
}

type GameResponse struct {
	ID           int64                `json:"id"`
	HomeTeamID   int64                `json:"homeTeamId"`
	AwayTeamID   int64                `json:"awayTeamId"`
	HomeScore    int32                `json:"homeScore"`
	AwayScore    int32                `json:"awayScore"`
	GameTime     time.Time            `json:"gameTime"`
	Status       string               `json:"status"`
	IsPlayoff    bool                 `json:"isPlayoff"`
	HomeTeamName *string              `json:"homeTeamName,omitempty"`
	AwayTeamName *string              `json:"awayTeamName,omitempty"`
	CreatedAt    *time.Time           `json:"createdAt,omitempty"`
	UpdatedAt    *time.Time           `json:"updatedAt,omitempty"`
	HomeStats    []GameDetailResponse `json:"homeStats,omitempty"`
	AwayStats    []GameDetailResponse `json:"awayStats,omitempty"`
}

type PaymentResponse struct {
	ID            int64     `json:"id"`
	UserID        int64     `json:"userId"`
	TransactionID string    `json:"transactionId"`
	Amount        int32     `json:"amount"`
	Tax           int32     `json:"tax"`
	Status        string    `json:"status"`
	PaymentDate   time.Time `json:"paymentDate"`
	FirstName     *string   `json:"firstName,omitempty"`
	LastName      *string   `json:"lastName,omitempty"`
	Email         *string   `json:"email,omitempty"`
}

type CheckoutSessionResponse struct {
	CheckoutSessionID string `json:"checkoutSessionId"`
	CheckoutURL       string `json:"checkoutUrl"`
	Amount            int32  `json:"amount"`
	Currency          string `json:"currency"`
}

type GameDetailResponse struct {
	ID           int64   `json:"id"`
	GameID       int64   `json:"gameId"`
	UserID       int64   `json:"userId"`
	Score        int32   `json:"score"`
	TeamID       *int64  `json:"teamId,omitempty"`
	FirstName    *string `json:"firstName,omitempty"`
	LastName     *string `json:"lastName,omitempty"`
	JerseyNumber *int32  `json:"jerseyNumber,omitempty"`
}

type PasswordResetTokenResponse struct {
	ID        int64     `json:"id"`
	Token     string    `json:"token"`
	ExpiresAt time.Time `json:"expiresAt"`
}

type AuthResponse struct {
	Token string       `json:"token"`
	User  UserResponse `json:"user"`
}

type RefreshTokenResponse struct {
	ID        int64     `json:"id"`
	UserID    int64     `json:"userId"`
	TokenHash string    `json:"tokenHash"`
	Valid     bool      `json:"valid"`
	ExpiresAt time.Time `json:"expiresAt"`
	CreatedAt time.Time `json:"createdAt"`
}
