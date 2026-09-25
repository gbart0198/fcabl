package auth

import (
	"crypto/rand"
	"encoding/hex"
	passwordvalidator "github.com/wagslane/go-password-validator"

	"golang.org/x/crypto/bcrypt"
)

const minEntropyBits = 60

const bcryptCost = 12

// PasswordService defines the interface for password operations
type PasswordService interface {
	HashPassword(password string) (string, error)
	VerifyPassword(hashedPassword, password string) error
	GenerateResetToken() (string, error)
	VerifyPasswordStrength(password string) error
}

// passwordService implements PasswordService interface
type passwordService struct{}

// NewPasswordService creates a new PasswordService instance
func NewPasswordService() PasswordService {
	return &passwordService{}
}

// HashPassword generates a bcrypt hash from a plaintext password
func (s *passwordService) HashPassword(password string) (string, error) {
	bytes, err := bcrypt.GenerateFromPassword([]byte(password), bcryptCost)
	return string(bytes), err
}

// VerifyPassword compares a plaintext password with a bcrypt hash
func (s *passwordService) VerifyPassword(hashedPassword, password string) error {
	return bcrypt.CompareHashAndPassword([]byte(hashedPassword), []byte(password))
}

// GenerateResetToken creates a secure random token for password resets
func (s *passwordService) GenerateResetToken() (string, error) {
	bytes := make([]byte, 64)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return hex.EncodeToString(bytes), nil
}

// VerifyPasswordStrength checks if a password meets strength requirements
// Uses the go-password-validator library to ensure the password has sufficient entropy
func (s *passwordService) VerifyPasswordStrength(password string) error {
	return passwordvalidator.Validate(password, minEntropyBits)
}
