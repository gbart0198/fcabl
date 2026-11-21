package auth

import (
	"crypto/rand"
	"encoding/hex"
	passwordvalidator "github.com/wagslane/go-password-validator"

	"golang.org/x/crypto/bcrypt"
)

const minEntropyBits = 60

const bcryptCost = 12

type PasswordService interface {
	HashPassword(password string) (string, error)
	VerifyPassword(hashedPassword, password string) error
	GenerateResetToken() (string, error)
	VerifyPasswordStrength(password string) error
}

type passwordService struct{}

func NewPasswordService() PasswordService {
	return &passwordService{}
}

func (s *passwordService) HashPassword(password string) (string, error) {
	bytes, err := bcrypt.GenerateFromPassword([]byte(password), bcryptCost)
	return string(bytes), err
}

func (s *passwordService) VerifyPassword(hashedPassword, password string) error {
	return bcrypt.CompareHashAndPassword([]byte(hashedPassword), []byte(password))
}

func (s *passwordService) GenerateResetToken() (string, error) {
	bytes := make([]byte, 64)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return hex.EncodeToString(bytes), nil
}

func (s *passwordService) VerifyPasswordStrength(password string) error {
	return passwordvalidator.Validate(password, minEntropyBits)
}
