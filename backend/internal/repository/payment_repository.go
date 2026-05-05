package repository

import (
	"context"

	"github.com/gbart/fcabl-api/internal/models"
)

type PaymentRepository interface {
	ListPayments(ctx context.Context) ([]models.PaymentResponse, error)
	GetPaymentByID(ctx context.Context, id int64) (models.PaymentResponse, error)
	GetPaymentByTransactionID(ctx context.Context, transactionID string) (models.PaymentResponse, error)
	ListPaymentsByUser(ctx context.Context, userID int64) ([]models.PaymentResponse, error)
	ListPaymentsByStatus(ctx context.Context, status string) ([]models.PaymentResponse, error)
	CreatePayment(ctx context.Context, req models.CreatePaymentRequest) (models.PaymentResponse, error)
	CreateCompletedPaymentAndApplyFee(ctx context.Context, req models.CreatePaymentRequest) (models.PaymentResponse, error)
	UpdatePaymentStatus(ctx context.Context, id int64, status string) error
	DeletePayment(ctx context.Context, id int64) error
}

type paymentRepository struct {
	queries *Queries
}

func NewPaymentRepository(queries *Queries) PaymentRepository {
	return &paymentRepository{queries: queries}
}

func (r *paymentRepository) ListPayments(ctx context.Context) ([]models.PaymentResponse, error) {
	payments, err := r.queries.ListPayments(ctx)
	if err != nil {
		return nil, err
	}
	responses := make([]models.PaymentResponse, len(payments))
	for i, payment := range payments {
		responses[i] = payment.toPaymentResponse()
	}
	return responses, nil
}

func (r *paymentRepository) GetPaymentByID(ctx context.Context, id int64) (models.PaymentResponse, error) {
	payment, err := r.queries.GetPaymentById(ctx, id)
	if err != nil {
		return models.PaymentResponse{}, err
	}
	return payment.toPaymentResponse(), nil
}

func (r *paymentRepository) GetPaymentByTransactionID(ctx context.Context, transactionID string) (models.PaymentResponse, error) {
	payment, err := r.queries.GetPaymentByTransactionId(ctx, transactionID)
	if err != nil {
		return models.PaymentResponse{}, err
	}
	return payment.toPaymentResponse(), nil
}

func (r *paymentRepository) ListPaymentsByUser(ctx context.Context, userID int64) ([]models.PaymentResponse, error) {
	payments, err := r.queries.ListPaymentsByUser(ctx, userID)
	if err != nil {
		return nil, err
	}
	responses := make([]models.PaymentResponse, len(payments))
	for i, payment := range payments {
		responses[i] = payment.toPaymentResponse()
	}
	return responses, nil
}

func (r *paymentRepository) ListPaymentsByStatus(ctx context.Context, status string) ([]models.PaymentResponse, error) {
	payments, err := r.queries.ListPaymentsByStatus(ctx, status)
	if err != nil {
		return nil, err
	}
	responses := make([]models.PaymentResponse, len(payments))
	for i, payment := range payments {
		responses[i] = payment.toPaymentResponse()
	}
	return responses, nil
}

func (r *paymentRepository) CreatePayment(ctx context.Context, req models.CreatePaymentRequest) (models.PaymentResponse, error) {
	params := CreatePaymentParams{
		UserID:        req.UserID,
		TransactionID: req.StripeID,
		Amount:        req.Amount,
		Tax:           req.Tax,
		Status:        req.Status,
	}
	payment, err := r.queries.CreatePayment(ctx, params)
	if err != nil {
		return models.PaymentResponse{}, err
	}
	return payment.toPaymentResponse(), nil
}

func (r *paymentRepository) CreateCompletedPaymentAndApplyFee(ctx context.Context, req models.CreatePaymentRequest) (models.PaymentResponse, error) {
	params := CreateCompletedPaymentAndApplyFeeParams{
		UserID:        req.UserID,
		TransactionID: req.StripeID,
		Amount:        req.Amount,
		Tax:           req.Tax,
	}
	payment, err := r.queries.CreateCompletedPaymentAndApplyFee(ctx, params)
	if err != nil {
		return models.PaymentResponse{}, err
	}
	return payment.toPaymentResponse(), nil
}

func (r *paymentRepository) UpdatePaymentStatus(ctx context.Context, id int64, status string) error {
	params := UpdatePaymentStatusParams{
		ID:     id,
		Status: status,
	}
	return r.queries.UpdatePaymentStatus(ctx, params)
}

func (r *paymentRepository) DeletePayment(ctx context.Context, id int64) error {
	return r.queries.DeletePayment(ctx, id)
}

func (p Payment) toPaymentResponse() models.PaymentResponse {
	return models.PaymentResponse{
		ID:            p.ID,
		UserID:        p.UserID,
		TransactionID: p.TransactionID,
		Amount:        p.Amount,
		Tax:           p.Tax,
		Status:        p.Status,
		PaymentDate:   p.PaymentDate.Time,
	}
}
