package service

import (
	"context"
	"errors"
	"fmt"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

type PaymentService interface {
	ListPayments(ctx context.Context) ([]models.PaymentResponse, error)
	GetPaymentByID(ctx context.Context, id int64) (models.PaymentResponse, error)
	GetPaymentByTransactionID(ctx context.Context, transactionID string) (models.PaymentResponse, error)
	ListPaymentsByPlayer(ctx context.Context, playerID int64) ([]models.PaymentResponse, error)
	ListPaymentsByStatus(ctx context.Context, status string) ([]models.PaymentResponse, error)
	CreatePayment(ctx context.Context, req models.CreatePaymentRequest) (models.PaymentResponse, error)
	UpdatePaymentStatus(ctx context.Context, id int64, status string) error
	DeletePayment(ctx context.Context, id int64) error
}

type paymentService struct {
	repository repository.PaymentRepository
}

func NewPaymentService(repository repository.PaymentRepository) PaymentService {
	return &paymentService{repository: repository}
}

func (s *paymentService) ListPayments(ctx context.Context) ([]models.PaymentResponse, error) {
	return s.repository.ListPayments(ctx)
}

func (s *paymentService) GetPaymentByID(ctx context.Context, id int64) (models.PaymentResponse, error) {
	return s.repository.GetPaymentByID(ctx, id)
}

func (s *paymentService) GetPaymentByTransactionID(ctx context.Context, transactionID string) (models.PaymentResponse, error) {
	return s.repository.GetPaymentByTransactionID(ctx, transactionID)
}

func (s *paymentService) ListPaymentsByPlayer(ctx context.Context, playerID int64) ([]models.PaymentResponse, error) {
	return s.repository.ListPaymentsByPlayer(ctx, playerID)
}

func (s *paymentService) ListPaymentsByStatus(ctx context.Context, status string) ([]models.PaymentResponse, error) {
	if err := validatePaymentStatus(status); err != nil {
		return nil, err
	}
	return s.repository.ListPaymentsByStatus(ctx, status)
}

func (s *paymentService) CreatePayment(ctx context.Context, req models.CreatePaymentRequest) (models.PaymentResponse, error) {
	if err := validatePaymentStatus(req.Status); err != nil {
		return models.PaymentResponse{}, err
	}
	if req.Amount <= 0 {
		return models.PaymentResponse{}, errors.New("amount must be greater than 0")
	}
	if req.StripeID == "" {
		return models.PaymentResponse{}, errors.New("stripeId is required")
	}
	return s.repository.CreatePayment(ctx, req)
}

func (s *paymentService) UpdatePaymentStatus(ctx context.Context, id int64, status string) error {
	if err := validatePaymentStatus(status); err != nil {
		return err
	}
	return s.repository.UpdatePaymentStatus(ctx, id, status)
}

func (s *paymentService) DeletePayment(ctx context.Context, id int64) error {
	return s.repository.DeletePayment(ctx, id)
}

func validatePaymentStatus(status string) error {
	validStatuses := map[string]bool{
		"completed": true,
		"pending":   true,
		"failed":    true,
	}
	if !validStatuses[status] {
		return fmt.Errorf("invalid status: %s. Must be one of: completed, pending, failed", status)
	}
	return nil
}
