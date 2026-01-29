// Package models contains API request and response models.
package models

import (
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

type Game struct {
	ID         int64     `json:"id"`
	HomeTeamID int64     `json:"homeTeamId"`
	AwayTeamID int64     `json:"awayTeamId"`
	HomeScore  int32     `json:"homeScore"`
	AwayScore  int32     `json:"awayScore"`
	GameTime   time.Time `json:"gameTime"`
	CreatedAt  time.Time `json:"createdAt"`
	UpdatedAt  time.Time `json:"updatedAt"`
	Status     string    `json:"status"`
	Teams      []Team    `json:"teams"`
}

type Team struct {
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type GameDetail struct {
	ID       int64 `json:"id"`
	GameID   int64 `json:"gameId"`
	PlayerID int64 `json:"playerId"`
	Score    int32 `json:"score"`
}

type PasswordResetToken struct {
	ID        int64     `json:"id"`
	UserID    int64     `json:"userId"`
	Token     string    `json:"token"`
	ExpiresAt time.Time `json:"expiresAt"`
	Used      bool      `json:"used"`
	CreatedAt time.Time `json:"createdAt"`
}

type Payment struct {
	ID            int64     `json:"id"`
	PlayerID      int64     `json:"playerId"`
	TransactionID string    `json:"transactionId"`
	Amount        int32     `json:"amount"`
	Status        string    `json:"status"`
	PaymentDate   time.Time `json:"paymentDate"`
}

type Player struct {
	ID           int64       `json:"id"`
	UserID       int64       `json:"userId"`
	TeamID       pgtype.Int8 `json:"teamId"`
	FeeRemainder int32       `json:"feeRemainder"`
	JerseyNumber pgtype.Int4 `json:"jerseyNumber"`
	CreatedAt    time.Time   `json:"createdAt"`
	UpdatedAt    time.Time   `json:"updatedAt"`
}

type User struct {
	ID           int64     `json:"id"`
	Email        string    `json:"email"`
	PhoneNumber  string    `json:"phoneNumber"`
	PasswordHash string    `json:"passwordHash"`
	FirstName    string    `json:"firstName"`
	LastName     string    `json:"lastName"`
	Role         string    `json:"role"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
}

// Query output / row types (copied from internal/repository/*.sql.go)

// Users
type GetUserByEmailRow struct {
	ID          int64     `json:"id"`
	Email       string    `json:"email"`
	PhoneNumber string    `json:"phoneNumber"`
	FirstName   string    `json:"firstName"`
	LastName    string    `json:"lastName"`
	Role        string    `json:"role"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

type GetUserByIdRow struct {
	ID          int64     `json:"id"`
	Email       string    `json:"email"`
	PhoneNumber string    `json:"phoneNumber"`
	FirstName   string    `json:"firstName"`
	LastName    string    `json:"lastName"`
	Role        string    `json:"role"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

type ListUsersRow struct {
	ID          int64     `json:"id"`
	Email       string    `json:"email"`
	PhoneNumber string    `json:"phoneNumber"`
	FirstName   string    `json:"firstName"`
	LastName    string    `json:"lastName"`
	Role        string    `json:"role"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

// Players
type GetPlayerWithUserAndTeamInfoRow struct {
	ID           int64       `json:"id"`
	UserID       int64       `json:"userId"`
	TeamID       pgtype.Int8 `json:"teamId"`
	Name         string      `json:"name"`
	JerseyNumber pgtype.Int4 `json:"jerseyNumber"`
	FirstName    string      `json:"firstName"`
	LastName     string      `json:"lastName"`
}

type GetPlayerWithUserInfoRow struct {
	ID           int64       `json:"id"`
	UserID       int64       `json:"userId"`
	TeamID       pgtype.Int8 `json:"teamId"`
	JerseyNumber pgtype.Int4 `json:"jerseyNumber"`
	FirstName    string      `json:"firstName"`
	LastName     string      `json:"lastName"`
}

type GetPlayerWithUserInfoDetailedRow struct {
	ID           int64       `json:"id"`
	UserID       int64       `json:"userId"`
	TeamID       pgtype.Int8 `json:"teamId"`
	FeeRemainder int32       `json:"feeRemainder"`
	JerseyNumber pgtype.Int4 `json:"jerseyNumber"`
	CreatedAt    time.Time   `json:"createdAt"`
	UpdatedAt    time.Time   `json:"updatedAt"`
	Email        string      `json:"email"`
	PhoneNumber  string      `json:"phoneNumber"`
	FirstName    string      `json:"firstName"`
	LastName     string      `json:"lastName"`
	Role         string      `json:"role"`
}

type ListPlayersWithUsersRow struct {
	ID           int64       `json:"id"`
	UserID       int64       `json:"userId"`
	TeamID       pgtype.Int8 `json:"teamId"`
	JerseyNumber pgtype.Int4 `json:"jerseyNumber"`
	FirstName    string      `json:"firstName"`
	LastName     string      `json:"lastName"`
}

type ListPlayersWithUsersDetailedRow struct {
	ID           int64       `json:"id"`
	UserID       int64       `json:"userId"`
	TeamID       pgtype.Int8 `json:"teamId"`
	FeeRemainder int32       `json:"feeRemainder"`
	JerseyNumber pgtype.Int4 `json:"jerseyNumber"`
	CreatedAt    time.Time   `json:"createdAt"`
	UpdatedAt    time.Time   `json:"updatedAt"`
	Email        string      `json:"email"`
	PhoneNumber  string      `json:"phoneNumber"`
	FirstName    string      `json:"firstName"`
	LastName     string      `json:"lastName"`
	Role         string      `json:"role"`
}

// Games
type GetGameWithTeamsRow struct {
	ID           int64     `json:"id"`
	HomeTeamID   int64     `json:"homeTeamId"`
	AwayTeamID   int64     `json:"awayTeamId"`
	HomeScore    int32     `json:"homeScore"`
	AwayScore    int32     `json:"awayScore"`
	GameTime     time.Time `json:"gameTime"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
	Status       string    `json:"status"`
	HomeTeamName string    `json:"homeTeamName"`
	AwayTeamName string    `json:"awayTeamName"`
}

type ListGamesByTeamRow struct {
	ID         int64     `json:"id"`
	HomeTeamID int64     `json:"homeTeamId"`
	AwayTeamID int64     `json:"awayTeamId"`
	HomeScore  int32     `json:"homeScore"`
	AwayScore  int32     `json:"awayScore"`
	GameTime   time.Time `json:"gameTime"`
	CreatedAt  time.Time `json:"createdAt"`
	UpdatedAt  time.Time `json:"updatedAt"`
	Status     string    `json:"status"`
	HomeName   string    `json:"homeName"`
	AwayName   string    `json:"awayName"`
}

type ListGamesWithTeamsRow struct {
	ID           int64     `json:"id"`
	HomeTeamID   int64     `json:"homeTeamId"`
	AwayTeamID   int64     `json:"awayTeamId"`
	HomeScore    int32     `json:"homeScore"`
	AwayScore    int32     `json:"awayScore"`
	GameTime     time.Time `json:"gameTime"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
	Status       string    `json:"status"`
	HomeTeamName string    `json:"homeTeamName"`
	AwayTeamName string    `json:"awayTeamName"`
}

// Teams
type GetTeamWithPlayersRow struct {
	ID           int64       `json:"id"`
	Name         string      `json:"name"`
	UserID       int64       `json:"userId"`
	FirstName    string      `json:"firstName"`
	LastName     string      `json:"lastName"`
	PlayerID     int64       `json:"playerId"`
	JerseyNumber pgtype.Int4 `json:"jerseyNumber"`
}

type GetTeamWithPlayersDetailedRow struct {
	ID           int64       `json:"id"`
	Name         string      `json:"name"`
	CreatedAt    time.Time   `json:"createdAt"`
	UpdatedAt    time.Time   `json:"updatedAt"`
	UserID       int64       `json:"userId"`
	FirstName    string      `json:"firstName"`
	LastName     string      `json:"lastName"`
	Email        string      `json:"email"`
	PhoneNumber  string      `json:"phoneNumber"`
	PlayerID     int64       `json:"playerId"`
	FeeRemainder int32       `json:"feeRemainder"`
	JerseyNumber pgtype.Int4 `json:"jerseyNumber"`
}

type ListTeamScheduleRow struct {
	ID           int64     `json:"id"`
	HomeTeamID   int64     `json:"homeTeamId"`
	AwayTeamID   int64     `json:"awayTeamId"`
	HomeScore    int32     `json:"homeScore"`
	AwayScore    int32     `json:"awayScore"`
	GameTime     time.Time `json:"gameTime"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
	Status       string    `json:"status"`
	HomeTeamName string    `json:"homeTeamName"`
	AwayTeamName string    `json:"awayTeamName"`
}

type ListTeamsWithPlayersRow struct {
	ID           int64       `json:"id"`
	Name         string      `json:"name"`
	UserID       pgtype.Int8 `json:"userId"`
	FirstName    pgtype.Text `json:"firstName"`
	LastName     pgtype.Text `json:"lastName"`
	PlayerID     pgtype.Int8 `json:"playerId"`
	JerseyNumber pgtype.Int4 `json:"jerseyNumber"`
}

type ListTeamsWithPlayersDetailedRow struct {
	ID           int64       `json:"id"`
	Name         string      `json:"name"`
	CreatedAt    time.Time   `json:"createdAt"`
	UpdatedAt    time.Time   `json:"updatedAt"`
	UserID       pgtype.Int8 `json:"userId"`
	FirstName    pgtype.Text `json:"firstName"`
	LastName     pgtype.Text `json:"lastName"`
	Email        pgtype.Text `json:"email"`
	PhoneNumber  pgtype.Text `json:"phoneNumber"`
	PlayerID     pgtype.Int8 `json:"playerId"`
	FeeRemainder pgtype.Int4 `json:"feeRemainder"`
	JerseyNumber pgtype.Int4 `json:"jerseyNumber"`
}

// Payments
type GetPaymentWithPlayerRow struct {
	ID            int64     `json:"id"`
	PlayerID      int64     `json:"playerId"`
	TransactionID string    `json:"transactionId"`
	Amount        int32     `json:"amount"`
	Status        string    `json:"status"`
	PaymentDate   time.Time `json:"paymentDate"`
	UserID        int64     `json:"userId"`
	Email         string    `json:"email"`
	FirstName     string    `json:"firstName"`
	LastName      string    `json:"lastName"`
}

type GetPlayerPaymentSummaryRow struct {
	PlayerID      int64 `json:"playerId"`
	TotalPayments int64 `json:"totalPayments"`
	TotalPaid     int64 `json:"totalPaid"`
	TotalPending  int64 `json:"totalPending"`
	TotalFailed   int64 `json:"totalFailed"`
}

type ListPaymentsWithPlayerInfoRow struct {
	ID            int64     `json:"id"`
	PlayerID      int64     `json:"playerId"`
	TransactionID string    `json:"transactionId"`
	Amount        int32     `json:"amount"`
	Status        string    `json:"status"`
	PaymentDate   time.Time `json:"paymentDate"`
	UserID        int64     `json:"userId"`
	FirstName     string    `json:"firstName"`
	LastName      string    `json:"lastName"`
	Email         string    `json:"email"`
}

// Game details
type ListGameDetailsVerboseRow struct {
	PlayerID     int64       `json:"playerId"`
	GameID       int64       `json:"gameId"`
	TeamID       pgtype.Int8 `json:"teamId"`
	FirstName    string      `json:"firstName"`
	LastName     string      `json:"lastName"`
	JerseyNumber pgtype.Int4 `json:"jerseyNumber"`
	Score        int32       `json:"score"`
}

// Password reset token rows
type CreatePasswordResetTokenRow struct {
	ID        int64     `json:"id"`
	Token     string    `json:"token"`
	ExpiresAt time.Time `json:"expiresAt"`
}
