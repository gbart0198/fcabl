// Package models contains API response models.
package models

import (
	"time"
)

// =============================================================================
// BASE ENTITY RESPONSES (Simple - minimal fields for list views)
// =============================================================================

type UserResponse struct {
	ID        int64   `json:"id" example:"1"`
	Email     string  `json:"email" example:"john.doe@example.com"`
	FirstName string  `json:"firstName" example:"John"`
	LastName  string  `json:"lastName" example:"Doe"`
	Role      *string `json:"role,omitempty" example:"user"`
}

type TeamResponse struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
}

type PlayerResponse struct {
	ID           int64  `json:"id"`
	UserID       int64  `json:"userId"`
	TeamID       *int64 `json:"teamId,omitempty"`
	JerseyNumber *int32 `json:"jerseyNumber,omitempty"`
}

type GameResponse struct {
	ID         int64     `json:"id"`
	HomeTeamID int64     `json:"homeTeamId"`
	AwayTeamID int64     `json:"awayTeamId"`
	HomeScore  int32     `json:"homeScore"`
	AwayScore  int32     `json:"awayScore"`
	GameTime   time.Time `json:"gameTime"`
	Status     string    `json:"status"`
}

type PaymentResponse struct {
	ID            int64     `json:"id"`
	PlayerID      int64     `json:"playerId"`
	TransactionID string    `json:"transactionId"`
	Amount        int32     `json:"amount"`
	Status        string    `json:"status"`
	PaymentDate   time.Time `json:"paymentDate"`
}

type GameDetailResponse struct {
	ID       int64 `json:"id"`
	GameID   int64 `json:"gameId"`
	PlayerID int64 `json:"playerId"`
	Score    int32 `json:"score"`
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

// =============================================================================
// DETAILED ENTITY RESPONSES (Full fields + optional timestamps)
// =============================================================================

type UserDetailedResponse struct {
	ID          int64      `json:"id" example:"1"`
	Email       string     `json:"email" example:"john.doe@example.com"`
	PhoneNumber *string    `json:"phoneNumber,omitempty" example:"+1234567890"`
	FirstName   string     `json:"firstName" example:"John"`
	LastName    string     `json:"lastName" example:"Doe"`
	Role        *string    `json:"role,omitempty" example:"admin"`
	CreatedAt   *time.Time `json:"createdAt,omitempty" example:"2024-01-15T10:30:00Z"`
	UpdatedAt   *time.Time `json:"updatedAt,omitempty" example:"2024-01-15T10:30:00Z"`
}

type UserWithPassword struct {
	ID           int64      `json:"id"`
	Email        string     `json:"email"`
	PhoneNumber  *string    `json:"phoneNumber,omitempty"`
	FirstName    string     `json:"firstName"`
	LastName     string     `json:"lastName"`
	Role         *string    `json:"role,omitempty"`
	CreatedAt    *time.Time `json:"createdAt,omitempty"`
	UpdatedAt    *time.Time `json:"updatedAt,omitempty"`
	PasswordHash string     `json:"passwordHash"`
}

type TeamDetailedResponse struct {
	ID        int64      `json:"id"`
	Name      string     `json:"name"`
	CreatedAt *time.Time `json:"createdAt,omitempty"`
	UpdatedAt *time.Time `json:"updatedAt,omitempty"`
}

type PlayerDetailedResponse struct {
	ID           int64      `json:"id"`
	UserID       int64      `json:"userId"`
	TeamID       *int64     `json:"teamId,omitempty"`
	FeeRemainder *int32     `json:"feeRemainder,omitempty"`
	JerseyNumber *int32     `json:"jerseyNumber,omitempty"`
	CreatedAt    *time.Time `json:"createdAt,omitempty"`
	UpdatedAt    *time.Time `json:"updatedAt,omitempty"`
}

type GameDetailedResponse struct {
	ID           int64      `json:"id"`
	HomeTeamID   int64      `json:"homeTeamId"`
	AwayTeamID   int64      `json:"awayTeamId"`
	HomeScore    int32      `json:"homeScore"`
	AwayScore    int32      `json:"awayScore"`
	GameTime     time.Time  `json:"gameTime"`
	Status       string     `json:"status"`
	HomeTeamName *string    `json:"homeTeamName,omitempty"`
	AwayTeamName *string    `json:"awayTeamName,omitempty"`
	CreatedAt    *time.Time `json:"createdAt,omitempty"`
	UpdatedAt    *time.Time `json:"updatedAt,omitempty"`
}

type DetailedGameWithStatsResponse struct {
	ID           int64                       `json:"id"`
	HomeTeamID   int64                       `json:"homeTeamId"`
	AwayTeamID   int64                       `json:"awayTeamId"`
	HomeScore    int32                       `json:"homeScore"`
	AwayScore    int32                       `json:"awayScore"`
	GameTime     time.Time                   `json:"gameTime"`
	Status       string                      `json:"status"`
	HomeTeamName *string                     `json:"homeTeamName,omitempty"`
	AwayTeamName *string                     `json:"awayTeamName,omitempty"`
	CreatedAt    *time.Time                  `json:"createdAt,omitempty"`
	UpdatedAt    *time.Time                  `json:"updatedAt,omitempty"`
	HomeStats    []GameDetailVerboseResponse `json:"homeStats"`
	AwayStats    []GameDetailVerboseResponse `json:"awayStats"`
}

type PaymentDetailedResponse struct {
	ID            int64     `json:"id"`
	PlayerID      int64     `json:"playerId"`
	TransactionID string    `json:"transactionId"`
	Amount        int32     `json:"amount"`
	Status        string    `json:"status"`
	PaymentDate   time.Time `json:"paymentDate"`
	UserID        *int64    `json:"userId,omitempty"`
	FirstName     *string   `json:"firstName,omitempty"`
	LastName      *string   `json:"lastName,omitempty"`
	Email         *string   `json:"email,omitempty"`
}

// =============================================================================
// COMPOSITE RESPONSES (With nested relationships)
// =============================================================================

type TeamWithPlayersResponse struct {
	TeamDetailedResponse
	Players []PlayerInfo `json:"players,omitempty"`
}

type PlayerInfo struct {
	ID           int64   `json:"id"`
	UserID       int64   `json:"userId"`
	FirstName    string  `json:"firstName"`
	LastName     string  `json:"lastName"`
	JerseyNumber *int32  `json:"jerseyNumber,omitempty"`
	Email        *string `json:"email,omitempty"`
	PhoneNumber  *string `json:"phoneNumber,omitempty"`
	FeeRemainder *int32  `json:"feeRemainder,omitempty"`
}

type PlayerWithUserResponse struct {
	ID           int64      `json:"id"`
	UserID       int64      `json:"userId"`
	TeamID       *int64     `json:"teamId,omitempty"`
	TeamName     *string    `json:"teamName,omitempty"`
	JerseyNumber *int32     `json:"jerseyNumber,omitempty"`
	FirstName    string     `json:"firstName"`
	LastName     string     `json:"lastName"`
	Email        *string    `json:"email,omitempty"`
	PhoneNumber  *string    `json:"phoneNumber,omitempty"`
	Role         *string    `json:"role,omitempty"`
	FeeRemainder *int32     `json:"feeRemainder,omitempty"`
	CreatedAt    *time.Time `json:"createdAt,omitempty"`
	UpdatedAt    *time.Time `json:"updatedAt,omitempty"`
}

type GameDetailVerboseResponse struct {
	ID           int64  `json:"id"`
	PlayerID     int64  `json:"playerId"`
	GameID       int64  `json:"gameId"`
	TeamID       *int64 `json:"teamId,omitempty"`
	FirstName    string `json:"firstName"`
	LastName     string `json:"lastName"`
	JerseyNumber *int32 `json:"jerseyNumber,omitempty"`
	Score        int32  `json:"score"`
}

// =============================================================================
// AGGREGATE/SUMMARY RESPONSES
// =============================================================================

type PlayerPaymentSummaryResponse struct {
	PlayerID      int64 `json:"playerId"`
	TotalPayments int64 `json:"totalPayments"`
	TotalPaid     int64 `json:"totalPaid"`
	TotalPending  int64 `json:"totalPending"`
	TotalFailed   int64 `json:"totalFailed"`
}

// =============================================================================
// API RESPONSE WRAPPERS (For Swagger documentation)
// =============================================================================

// UserListResponse represents the response structure for listing users
type UserListResponse struct {
	Data []UserResponse `json:"data"`
}

// UserDetailedResponseWrapper represents the response structure for getting a single user
type UserDetailedResponseWrapper struct {
	Data UserDetailedResponse `json:"data"`
}

// UserIDResponse represents the response structure returning a user ID
type UserIDResponse struct {
	Data int64 `json:"data" example:"42"`
}

// EmptyResponse represents an empty success response
type EmptyResponse struct {
	Data any `json:"data"`
}

// ErrorResponse represents an error response
type ErrorResponse struct {
	Error string `json:"error" example:"Failed to fetch user"`
}
