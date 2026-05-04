package service

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"strconv"
	"strings"

	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gbart/fcabl-api/internal/repository"
	"github.com/jackc/pgx/v5"
	stripe "github.com/stripe/stripe-go/v85"
	stripeclient "github.com/stripe/stripe-go/v85"
	"github.com/stripe/stripe-go/v85/webhook"
)

type PaymentService interface {
	ListPayments(ctx context.Context) ([]models.PaymentResponse, error)
	GetPaymentByID(ctx context.Context, id int64) (models.PaymentResponse, error)
	GetPaymentByTransactionID(ctx context.Context, transactionID string) (models.PaymentResponse, error)
	ListPaymentsByUser(ctx context.Context, userID int64) ([]models.PaymentResponse, error)
	ListPaymentsByStatus(ctx context.Context, status string) ([]models.PaymentResponse, error)
	CreatePayment(ctx context.Context, req models.CreatePaymentRequest) (models.PaymentResponse, error)
	CreateCheckoutSession(ctx context.Context, userID int64, idempotencyKey string, amount int32) (models.CheckoutSessionResponse, error)
	HandleStripeWebhook(ctx context.Context, payload []byte, signature string) error
	UpdatePaymentStatus(ctx context.Context, id int64, status string) error
	DeletePayment(ctx context.Context, id int64) error
}

type stripeCheckoutSessionCreator interface {
	Create(ctx context.Context, params *stripe.CheckoutSessionCreateParams) (*stripe.CheckoutSession, error)
}

type stripeCheckoutClient struct {
	client *stripeclient.Client
}

func (c *stripeCheckoutClient) Create(ctx context.Context, params *stripe.CheckoutSessionCreateParams) (*stripe.CheckoutSession, error) {
	return c.client.V1CheckoutSessions.Create(ctx, params)
}

type paymentService struct {
	repository repository.PaymentRepository
	userRepo   repository.UserRepository
	stripe     stripeCheckoutSessionCreator
	cfg        *config.Config
}

func NewPaymentService(repository repository.PaymentRepository, userRepo repository.UserRepository, cfg *config.Config) PaymentService {
	return &paymentService{
		repository: repository,
		userRepo:   userRepo,
		stripe:     &stripeCheckoutClient{client: stripeclient.NewClient(cfg.StripeSecretKey)},
		cfg:        cfg,
	}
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

func (s *paymentService) ListPaymentsByUser(ctx context.Context, userID int64) ([]models.PaymentResponse, error) {
	return s.repository.ListPaymentsByUser(ctx, userID)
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

func (s *paymentService) CreateCheckoutSession(ctx context.Context, userID int64, idempotencyKey string, amount int32) (models.CheckoutSessionResponse, error) {
	if userID <= 0 {
		slog.WarnContext(ctx, "Checkout session rejected: invalid user ID",
			observability.AppendContextFields(ctx, "user_id", userID)...,
		)
		return models.CheckoutSessionResponse{}, errors.New("Invalid userID")
	}
	idempotencyKey = strings.TrimSpace(idempotencyKey)
	if idempotencyKey == "" {
		slog.WarnContext(ctx, "Checkout session rejected: missing idempotency key",
			observability.AppendContextFields(ctx, "user_id", userID)...,
		)
		return models.CheckoutSessionResponse{}, errors.New("idempotency key is required")
	}
	if amount <= 0 {
		slog.WarnContext(ctx, "Checkout session rejected: invalid amount",
			observability.AppendContextFields(ctx, "user_id", userID, "amount", amount)...,
		)
		return models.CheckoutSessionResponse{}, errors.New("amount must be greater than 0")
	}

	user, err := s.userRepo.GetUserByID(ctx, userID)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to load user for checkout session",
			observability.AppendContextFields(ctx, "user_id", userID, "error", err)...,
		)
		return models.CheckoutSessionResponse{}, err
	}
	if user.FeeRemainder == nil {
		slog.ErrorContext(ctx, "Checkout session failed: user fee remainder unavailable",
			observability.AppendContextFields(ctx, "user_id", userID)...,
		)
		return models.CheckoutSessionResponse{}, errors.New("user fee remainder is unavailable")
	}
	if *user.FeeRemainder < amount {
		slog.WarnContext(ctx, "Checkout session rejected: amount exceeds fee remainder",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"amount", amount,
				"fee_remainder", *user.FeeRemainder,
			)...,
		)
		return models.CheckoutSessionResponse{}, errors.New("amount exceeds fee remainder")
	}

	params := &stripe.CheckoutSessionCreateParams{
		CancelURL:         stripe.String(s.cfg.StripeCheckoutCancelURL),
		ClientReferenceID: stripe.String(strconv.FormatInt(userID, 10)),
		CustomerCreation:  stripe.String("always"),
		LineItems: []*stripe.CheckoutSessionCreateLineItemParams{{
			PriceData: &stripe.CheckoutSessionCreateLineItemPriceDataParams{
				Currency:   stripe.String(strings.ToLower(s.cfg.StripeCurrency)),
				UnitAmount: stripe.Int64(int64(amount)),
				ProductData: &stripe.CheckoutSessionCreateLineItemPriceDataProductDataParams{
					Name: stripe.String("FCABL Payment"),
				},
			},
			Quantity: stripe.Int64(1),
		}},
		Mode:       stripe.String(string(stripe.CheckoutSessionModePayment)),
		SuccessURL: stripe.String(s.cfg.StripeCheckoutSuccessURL),
	}
	params.SetIdempotencyKey(idempotencyKey)
	params.AddMetadata("userId", strconv.FormatInt(userID, 10))
	if user.Email != "" {
		params.CustomerEmail = stripe.String(user.Email)
	}

	session, err := s.stripe.Create(ctx, params)
	if err != nil {
		slog.ErrorContext(ctx, "Stripe checkout session creation failed",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"amount", amount,
				"error", err,
			)...,
		)
		return models.CheckoutSessionResponse{}, err
	}

	slog.InfoContext(ctx, "Stripe checkout session created",
		observability.AppendContextFields(ctx,
			"user_id", userID,
			"checkout_session_id", session.ID,
			"amount", amount,
		)...,
	)

	return models.CheckoutSessionResponse{
		CheckoutSessionID: session.ID,
		CheckoutURL:       session.URL,
		Amount:            amount,
		Currency:          strings.ToLower(s.cfg.StripeCurrency),
	}, nil
}

func (s *paymentService) HandleStripeWebhook(ctx context.Context, payload []byte, signature string) error {
	event, err := webhook.ConstructEventWithOptions(payload, signature, s.cfg.StripeWebhookSecret, webhook.ConstructEventOptions{IgnoreAPIVersionMismatch: true})
	if err != nil {
		slog.WarnContext(ctx, "Stripe webhook signature validation failed",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		return err
	}

	slog.InfoContext(ctx, "Stripe webhook parsed",
		observability.AppendContextFields(ctx,
			"event_type", string(event.Type),
			"event_id", event.ID,
		)...,
	)

	switch event.Type {
	case stripe.EventTypeCheckoutSessionCompleted:
		return s.recordCheckoutSessionEvent(ctx, event, "completed")
	case stripe.EventTypeCheckoutSessionAsyncPaymentFailed, stripe.EventTypeCheckoutSessionExpired:
		return s.recordCheckoutSessionEvent(ctx, event, "failed")
	default:
		slog.InfoContext(ctx, "Stripe webhook event ignored",
			observability.AppendContextFields(ctx,
				"event_type", string(event.Type),
				"event_id", event.ID,
			)...,
		)
		return nil
	}
}

func (s *paymentService) recordCheckoutSessionEvent(ctx context.Context, event stripe.Event, status string) error {
	var session stripe.CheckoutSession
	if err := json.Unmarshal(event.Data.Raw, &session); err != nil {
		slog.ErrorContext(ctx, "Failed to parse Stripe checkout session event",
			observability.AppendContextFields(ctx,
				"event_type", string(event.Type),
				"event_id", event.ID,
				"error", err,
			)...,
		)
		return err
	}

	if session.ID == "" {
		slog.ErrorContext(ctx, "Stripe checkout session event missing session ID",
			observability.AppendContextFields(ctx,
				"event_type", string(event.Type),
				"event_id", event.ID,
			)...,
		)
		return errors.New("stripe checkout session id is required")
	}

	if _, err := s.repository.GetPaymentByTransactionID(ctx, session.ID); err == nil {
		slog.InfoContext(ctx, "Stripe webhook ignored duplicate payment event",
			observability.AppendContextFields(ctx,
				"event_type", string(event.Type),
				"event_id", event.ID,
				"checkout_session_id", session.ID,
			)...,
		)
		return nil
	} else if !errors.Is(err, pgx.ErrNoRows) {
		slog.ErrorContext(ctx, "Failed to check existing payment for Stripe event",
			observability.AppendContextFields(ctx,
				"event_type", string(event.Type),
				"event_id", event.ID,
				"checkout_session_id", session.ID,
				"error", err,
			)...,
		)
		return err
	}

	userID, err := extractStripeUserID(session)
	if err != nil {
		slog.WarnContext(ctx, "Failed to extract user ID from Stripe checkout session",
			observability.AppendContextFields(ctx,
				"event_type", string(event.Type),
				"event_id", event.ID,
				"checkout_session_id", session.ID,
				"error", err,
			)...,
		)
		return err
	}

	req := models.CreatePaymentRequest{
		UserID:   userID,
		StripeID: session.ID,
		Amount:   int32(session.AmountTotal),
		Status:   status,
	}

	if status == "completed" {
		_, err = s.repository.CreateCompletedPaymentAndApplyFee(ctx, req)
	} else {
		_, err = s.repository.CreatePayment(ctx, req)
	}
	if err != nil && strings.Contains(strings.ToLower(err.Error()), "duplicate") {
		slog.InfoContext(ctx, "Stripe payment event ignored duplicate write",
			observability.AppendContextFields(ctx,
				"event_type", string(event.Type),
				"event_id", event.ID,
				"checkout_session_id", session.ID,
				"user_id", userID,
			)...,
		)
		return nil
	}
	if err != nil {
		slog.ErrorContext(ctx, "Failed to record Stripe payment event",
			observability.AppendContextFields(ctx,
				"event_type", string(event.Type),
				"event_id", event.ID,
				"checkout_session_id", session.ID,
				"user_id", userID,
				"status", status,
				"error", err,
			)...,
		)
		return err
	}

	slog.InfoContext(ctx, "Recorded Stripe payment event",
		observability.AppendContextFields(ctx,
			"event_type", string(event.Type),
			"event_id", event.ID,
			"checkout_session_id", session.ID,
			"user_id", userID,
			"status", status,
		)...,
	)
	return err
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

func extractStripeUserID(session stripe.CheckoutSession) (int64, error) {
	if session.ClientReferenceID != "" {
		userID, err := strconv.ParseInt(session.ClientReferenceID, 10, 64)
		if err == nil && userID > 0 {
			return userID, nil
		}
	}

	if userIDValue, ok := session.Metadata["userId"]; ok {
		userID, err := strconv.ParseInt(userIDValue, 10, 64)
		if err == nil && userID > 0 {
			return userID, nil
		}
	}

	return 0, errors.New("userId missing from stripe checkout session")
}
