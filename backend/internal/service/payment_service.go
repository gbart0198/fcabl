package service

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"math"
	"strconv"
	"strings"
	"time"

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
	emailSvc   EmailService
	stripe     stripeCheckoutSessionCreator
	cfg        *config.Config
	runAsync   func(task func())
}

func NewPaymentService(repository repository.PaymentRepository, userRepo repository.UserRepository, emailSvc EmailService, cfg *config.Config) PaymentService {
	return &paymentService{
		repository: repository,
		userRepo:   userRepo,
		emailSvc:   emailSvc,
		stripe:     &stripeCheckoutClient{client: stripeclient.NewClient(cfg.StripeSecretKey)},
		cfg:        cfg,
		runAsync:   func(task func()) { go task() },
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

	totalChargeAmount, processingFeeAmount, err := calculateStripeChargeAmounts(amount)
	if err != nil {
		slog.ErrorContext(ctx, "Checkout session failed: unable to calculate processing fee",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"amount", amount,
				"error", err,
			)...,
		)
		return models.CheckoutSessionResponse{}, err
	}

	lineItems := []*stripe.CheckoutSessionCreateLineItemParams{{
		PriceData: &stripe.CheckoutSessionCreateLineItemPriceDataParams{
			Currency:   stripe.String(strings.ToLower(s.cfg.StripeCurrency)),
			UnitAmount: stripe.Int64(int64(amount)),
			ProductData: &stripe.CheckoutSessionCreateLineItemPriceDataProductDataParams{
				Name: stripe.String("FCABL Payment"),
			},
		},
		Quantity: stripe.Int64(1),
	}}
	if processingFeeAmount > 0 {
		lineItems = append(lineItems, &stripe.CheckoutSessionCreateLineItemParams{
			PriceData: &stripe.CheckoutSessionCreateLineItemPriceDataParams{
				Currency:   stripe.String(strings.ToLower(s.cfg.StripeCurrency)),
				UnitAmount: stripe.Int64(int64(processingFeeAmount)),
				ProductData: &stripe.CheckoutSessionCreateLineItemPriceDataProductDataParams{
					Name: stripe.String("Processing Fee"),
				},
			},
			Quantity: stripe.Int64(1),
		})
	}

	params := &stripe.CheckoutSessionCreateParams{
		CancelURL:         stripe.String(s.cfg.StripeCheckoutCancelURL),
		ClientReferenceID: stripe.String(strconv.FormatInt(userID, 10)),
		CustomerCreation:  stripe.String("always"),
		LineItems:         lineItems,
		Mode:              stripe.String(string(stripe.CheckoutSessionModePayment)),
		SuccessURL:        stripe.String(s.cfg.StripeCheckoutSuccessURL),
	}
	params.SetIdempotencyKey(idempotencyKey)
	params.AddMetadata("userId", strconv.FormatInt(userID, 10))
	params.AddMetadata("principalAmount", strconv.FormatInt(int64(amount), 10))
	params.AddMetadata("processingFeeAmount", strconv.FormatInt(int64(processingFeeAmount), 10))
	params.AddMetadata("totalChargeAmount", strconv.FormatInt(int64(totalChargeAmount), 10))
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

	principalAmount, err := extractStripePrincipalAmount(session)
	if err != nil {
		slog.WarnContext(ctx, "Failed to extract principal amount from Stripe checkout session",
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
		Amount:   principalAmount,
		Tax:      0,
		Status:   status,
	}
	chargedAmount := extractStripeChargedAmount(session)
	if chargedAmount <= 0 {
		chargedAmount = req.Amount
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
	if status == "completed" {
		s.sendUserPaymentReceiptEmail(ctx, userID, session.ID, chargedAmount)
	} else if status == "failed" {
		s.sendSupportPaymentFailureEmail(ctx, event, userID, session.ID, chargedAmount)
	}
	return err
}

func (s *paymentService) sendUserPaymentReceiptEmail(ctx context.Context, userID int64, transactionID string, amount int32) {
	if s.emailSvc == nil {
		return
	}

	s.asyncWithContext(ctx, userID, func(asyncCtx context.Context) {
		user, err := s.userRepo.GetUserByID(asyncCtx, userID)
		if err != nil {
			slog.ErrorContext(asyncCtx, "Failed to load user for payment receipt email",
				observability.AppendContextFields(asyncCtx,
					"user_id", userID,
					"transaction_id", transactionID,
					"error", err,
				)...,
			)
			return
		}

		email := strings.TrimSpace(user.Email)
		if email == "" {
			slog.WarnContext(asyncCtx, "Skipping payment receipt email: user email missing",
				observability.AppendContextFields(asyncCtx,
					"user_id", userID,
					"transaction_id", transactionID,
				)...,
			)
			return
		}

		displayAmount := formatEmailAmount(amount, s.cfg.StripeCurrency)
		html := buildPaymentReceiptEmail(user.FirstName, displayAmount, strings.ToUpper(s.cfg.StripeCurrency), transactionID)
		if err := s.emailSvc.SendEmail(EmailRequest{
			Sender:      "no-reply@fcabl.com",
			Destination: []string{email},
			Subject:     "Thank you for your payment!",
			Content:     html,
		}); err != nil {
			slog.ErrorContext(asyncCtx, "Failed to send payment receipt email",
				observability.AppendContextFields(asyncCtx,
					"user_id", userID,
					"transaction_id", transactionID,
					"error", err,
				)...,
			)
			return
		}

		slog.InfoContext(asyncCtx, "Payment receipt email sent",
			observability.AppendContextFields(asyncCtx,
				"user_id", userID,
				"transaction_id", transactionID,
			)...,
		)
	})
}

func (s *paymentService) sendSupportPaymentFailureEmail(ctx context.Context, event stripe.Event, userID int64, transactionID string, amount int32) {
	if s.emailSvc == nil {
		return
	}

	supportEmail := strings.TrimSpace(s.cfg.SupportEmail)
	if supportEmail == "" {
		slog.WarnContext(ctx, "Skipping support payment failure email: support recipient missing",
			observability.AppendContextFields(ctx,
				"user_id", userID,
				"transaction_id", transactionID,
				"event_id", event.ID,
			)...,
		)
		return
	}

	s.asyncWithContext(ctx, userID, func(asyncCtx context.Context) {
		displayAmount := formatEmailAmount(amount, s.cfg.StripeCurrency)
		html := buildSupportPaymentFailureEmail(
			event.ID,
			string(event.Type),
			transactionID,
			userID,
			displayAmount,
			strings.ToUpper(s.cfg.StripeCurrency),
			time.Unix(event.Created, 0).UTC().Format(time.RFC3339),
		)
		if err := s.emailSvc.SendEmail(EmailRequest{
			Sender:      "no-reply@fcabl.com",
			Destination: []string{supportEmail},
			Subject:     "FCABL payment transaction failed",
			Content:     html,
		}); err != nil {
			slog.ErrorContext(asyncCtx, "Failed to send support payment failure email",
				observability.AppendContextFields(asyncCtx,
					"user_id", userID,
					"transaction_id", transactionID,
					"event_id", event.ID,
					"error", err,
				)...,
			)
			return
		}

		slog.InfoContext(asyncCtx, "Support payment failure email sent",
			observability.AppendContextFields(asyncCtx,
				"user_id", userID,
				"transaction_id", transactionID,
				"event_id", event.ID,
			)...,
		)
	})
}

func (s *paymentService) asyncWithContext(ctx context.Context, userID int64, fn func(asyncCtx context.Context)) {
	runner := s.runAsync
	if runner == nil {
		runner = func(task func()) { go task() }
	}
	requestID := observability.RequestIDFromContext(ctx)
	runner(func() {
		asyncCtx := observability.WithRequestID(context.Background(), requestID)
		asyncCtx = observability.WithUserID(asyncCtx, userID)
		fn(asyncCtx)
	})
}

func formatEmailAmount(amount int32, currency string) string {
	return fmt.Sprintf("%s %.2f", strings.ToUpper(currency), float64(amount)/100)
}

func buildPaymentReceiptEmail(firstName, amount, currency, transactionID string) string {
	name := strings.TrimSpace(firstName)
	if name == "" {
		name = "there"
	}

	return fmt.Sprintf(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Payment received - FCABL</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background-color:#1a1a2e;padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:24px;letter-spacing:2px;">FCABL</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 40px 32px;">
              <h2 style="margin:0 0 16px;color:#1a1a2e;font-size:20px;">Thank you for your payment, %s!</h2>
              <p style="margin:0 0 16px;color:#4b5563;font-size:15px;line-height:1.6;">
                We have received your payment of <strong>%s</strong>.
              </p>
              <p style="margin:0;color:#6b7280;font-size:13px;line-height:1.6;">
                Transaction ID: <strong>%s</strong><br/>
                Currency: <strong>%s</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f9fafb;padding:24px 40px;border-top:1px solid #e5e7eb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;text-align:center;">
                If you have any questions about this payment, please contact support.<br/>
                &copy; FCABL. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`, name, amount, transactionID, currency)
}

func buildSupportPaymentFailureEmail(eventID, eventType, transactionID string, userID int64, amount, currency, occurredAt string) string {
	return fmt.Sprintf(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Payment failure alert - FCABL</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background-color:#7f1d1d;padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:24px;letter-spacing:1px;">FCABL Payment Alert</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 40px 32px;">
              <h2 style="margin:0 0 16px;color:#7f1d1d;font-size:20px;">A payment transaction failed</h2>
              <p style="margin:0 0 20px;color:#4b5563;font-size:15px;line-height:1.6;">
                Stripe reported a failed checkout event. Review the details below.
              </p>
              <table width="100%%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:6px;">
                <tr><td style="padding:10px 12px;color:#374151;font-size:13px;border-bottom:1px solid #e5e7eb;"><strong>Event ID:</strong> %s</td></tr>
                <tr><td style="padding:10px 12px;color:#374151;font-size:13px;border-bottom:1px solid #e5e7eb;"><strong>Event Type:</strong> %s</td></tr>
                <tr><td style="padding:10px 12px;color:#374151;font-size:13px;border-bottom:1px solid #e5e7eb;"><strong>Transaction ID:</strong> %s</td></tr>
                <tr><td style="padding:10px 12px;color:#374151;font-size:13px;border-bottom:1px solid #e5e7eb;"><strong>User ID:</strong> %d</td></tr>
                <tr><td style="padding:10px 12px;color:#374151;font-size:13px;border-bottom:1px solid #e5e7eb;"><strong>Amount:</strong> %s</td></tr>
                <tr><td style="padding:10px 12px;color:#374151;font-size:13px;border-bottom:1px solid #e5e7eb;"><strong>Currency:</strong> %s</td></tr>
                <tr><td style="padding:10px 12px;color:#374151;font-size:13px;"><strong>Occurred At:</strong> %s</td></tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f9fafb;padding:24px 40px;border-top:1px solid #e5e7eb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;text-align:center;">
                This message was automatically generated by the FCABL payments webhook.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`, eventID, eventType, transactionID, userID, amount, currency, occurredAt)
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

func extractStripePrincipalAmount(session stripe.CheckoutSession) (int32, error) {
	if principalAmountValue, ok := session.Metadata["principalAmount"]; ok {
		principalAmount, err := strconv.ParseInt(principalAmountValue, 10, 32)
		if err == nil && principalAmount > 0 {
			return int32(principalAmount), nil
		}
	}
	if session.AmountSubtotal > 0 && session.AmountSubtotal <= math.MaxInt32 {
		return int32(session.AmountSubtotal), nil
	}
	return 0, errors.New("principal amount missing from stripe checkout session")
}

func extractStripeChargedAmount(session stripe.CheckoutSession) int32 {
	if session.AmountTotal > 0 && session.AmountTotal <= math.MaxInt32 {
		return int32(session.AmountTotal)
	}
	if session.AmountSubtotal > 0 && session.AmountSubtotal <= math.MaxInt32 {
		return int32(session.AmountSubtotal)
	}
	return 0
}

func calculateStripeChargeAmounts(amount int32) (int32, int32, error) {
	if amount <= 0 {
		return 0, 0, errors.New("amount must be greater than 0")
	}

	const fixedFeeCents int64 = 30
	const grossRateNumerator int64 = 971
	const grossRateDenominator int64 = 1000

	numerator := grossRateDenominator*(int64(amount)+fixedFeeCents) + (grossRateNumerator - 1)
	totalChargeAmount := numerator / grossRateNumerator
	if totalChargeAmount > math.MaxInt32 {
		return 0, 0, errors.New("amount exceeds supported limit")
	}

	processingFeeAmount := totalChargeAmount - int64(amount)
	if processingFeeAmount < 0 || processingFeeAmount > math.MaxInt32 {
		return 0, 0, errors.New("processing fee exceeds supported limit")
	}

	return int32(totalChargeAmount), int32(processingFeeAmount), nil
}
