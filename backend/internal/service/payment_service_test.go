package service

import (
	"context"
	"encoding/hex"
	"encoding/json"
	"errors"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
	"github.com/jackc/pgx/v5"
	stripe "github.com/stripe/stripe-go/v85"
	"github.com/stripe/stripe-go/v85/webhook"
)

type mockStripeCheckoutCreator struct {
	createResult *stripe.CheckoutSession
	createErr    error
	lastParams   *stripe.CheckoutSessionCreateParams
	createCalled bool
}

func (m *mockStripeCheckoutCreator) Create(ctx context.Context, params *stripe.CheckoutSessionCreateParams) (*stripe.CheckoutSession, error) {
	m.createCalled = true
	m.lastParams = params
	return m.createResult, m.createErr
}

type mockPaymentRepo struct {
	listPaymentsResult            []models.PaymentResponse
	listPaymentsErr               error
	getPaymentByIDResult          models.PaymentResponse
	getPaymentByIDErr             error
	getPaymentByTransactionResult models.PaymentResponse
	getPaymentByTransactionErr    error
	listPaymentsByUserResult      []models.PaymentResponse
	listPaymentsByUserErr         error
	listPaymentsByStatusResult    []models.PaymentResponse
	listPaymentsByStatusErr       error
	createPaymentResult           models.PaymentResponse
	createPaymentErr              error
	createCompletedResult         models.PaymentResponse
	createCompletedErr            error
	updatePaymentStatusErr        error
	deletePaymentErr              error
	lastCreatePaymentReq          models.CreatePaymentRequest
	createPaymentCalled           bool
	lastCreateCompletedReq        models.CreatePaymentRequest
	createCompletedCalled         bool
	getByTransactionCalled        bool
	lastTransactionID             string
}

type mockPaymentEmailService struct {
	sendErr  error
	requests []EmailRequest
}

func (m *mockPaymentEmailService) SendEmail(request EmailRequest) error {
	cloned := request
	cloned.Destination = append([]string(nil), request.Destination...)
	m.requests = append(m.requests, cloned)
	return m.sendErr
}

func (m *mockPaymentRepo) ListPayments(ctx context.Context) ([]models.PaymentResponse, error) {
	return m.listPaymentsResult, m.listPaymentsErr
}

func (m *mockPaymentRepo) GetPaymentByID(ctx context.Context, id int64) (models.PaymentResponse, error) {
	return m.getPaymentByIDResult, m.getPaymentByIDErr
}

func (m *mockPaymentRepo) GetPaymentByTransactionID(ctx context.Context, transactionID string) (models.PaymentResponse, error) {
	m.getByTransactionCalled = true
	m.lastTransactionID = transactionID
	return m.getPaymentByTransactionResult, m.getPaymentByTransactionErr
}

func (m *mockPaymentRepo) ListPaymentsByUser(ctx context.Context, userID int64) ([]models.PaymentResponse, error) {
	return m.listPaymentsByUserResult, m.listPaymentsByUserErr
}

func (m *mockPaymentRepo) ListPaymentsByStatus(ctx context.Context, status string) ([]models.PaymentResponse, error) {
	return m.listPaymentsByStatusResult, m.listPaymentsByStatusErr
}

func (m *mockPaymentRepo) CreatePayment(ctx context.Context, req models.CreatePaymentRequest) (models.PaymentResponse, error) {
	m.createPaymentCalled = true
	m.lastCreatePaymentReq = req
	return m.createPaymentResult, m.createPaymentErr
}

func (m *mockPaymentRepo) CreateCompletedPaymentAndApplyFee(ctx context.Context, req models.CreatePaymentRequest) (models.PaymentResponse, error) {
	m.createCompletedCalled = true
	m.lastCreateCompletedReq = req
	return m.createCompletedResult, m.createCompletedErr
}

func (m *mockPaymentRepo) UpdatePaymentStatus(ctx context.Context, id int64, status string) error {
	return m.updatePaymentStatusErr
}

func (m *mockPaymentRepo) DeletePayment(ctx context.Context, id int64) error {
	return m.deletePaymentErr
}

func newPaymentTestService(paymentRepo repository.PaymentRepository, userRepo repository.UserRepository, emailSvc EmailService, stripeClient stripeCheckoutSessionCreator, cfg *config.Config) *paymentService {
	return &paymentService{
		repository: paymentRepo,
		userRepo:   userRepo,
		emailSvc:   emailSvc,
		stripe:     stripeClient,
		cfg:        cfg,
		runAsync:   func(task func()) { task() },
	}
}

func paymentTestConfig() *config.Config {
	return &config.Config{
		StripeSecretKey:          "sk_test_123",
		StripeWebhookSecret:      "whsec_test_123",
		StripeCheckoutSuccessURL: "http://localhost:5173/payment/success",
		StripeCheckoutCancelURL:  "http://localhost:5173/payment/cancel",
		StripeCurrency:           "usd",
		SupportEmail:             "support@fcabl.com",
	}
}

func signedStripeEventPayload(t *testing.T, secret string, session stripe.CheckoutSession, eventType stripe.EventType) ([]byte, string) {
	t.Helper()

	sessionRaw, err := json.Marshal(session)
	if err != nil {
		t.Fatalf("marshal session: %v", err)
	}

	eventBody := map[string]any{
		"id":          "evt_test_123",
		"object":      "event",
		"api_version": stripe.APIVersion,
		"created":     time.Now().Unix(),
		"data": map[string]any{
			"object": json.RawMessage(sessionRaw),
		},
		"livemode":         false,
		"pending_webhooks": 1,
		"request":          map[string]any{"id": "req_123", "idempotency_key": "idem_123"},
		"type":             string(eventType),
	}

	payload, err := json.Marshal(eventBody)
	if err != nil {
		t.Fatalf("marshal event: %v", err)
	}

	now := time.Now()
	signature := webhook.ComputeSignature(now, payload, secret)
	header := "t=" + strconv.FormatInt(now.Unix(), 10) + ",v1=" + hex.EncodeToString(signature)
	return payload, header
}

func TestCreateCheckoutSession_Success(t *testing.T) {
	feeRemainder := int32(15000)
	userRepo := &MockUserRepo{mockUserDetailedResponse: models.UserResponse{ID: 7, Email: "player@example.com", FirstName: "Pat", LastName: "Player", FeeRemainder: &feeRemainder}}
	stripeClient := &mockStripeCheckoutCreator{createResult: &stripe.CheckoutSession{ID: "cs_test_123", URL: "https://checkout.stripe.com/c/pay/cs_test_123"}}
	repo := &mockPaymentRepo{}
	svc := newPaymentTestService(repo, userRepo, nil, stripeClient, paymentTestConfig())

	resp, err := svc.CreateCheckoutSession(context.Background(), 7, "idem-123", 5000)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if resp.CheckoutSessionID != "cs_test_123" {
		t.Fatalf("expected checkout session id, got %q", resp.CheckoutSessionID)
	}
	if !stripeClient.createCalled {
		t.Fatal("expected stripe create to be called")
	}
	if stripeClient.lastParams == nil || stripeClient.lastParams.IdempotencyKey == nil || *stripeClient.lastParams.IdempotencyKey != "idem-123" {
		t.Fatal("expected idempotency key to be passed to stripe")
	}
	if stripeClient.lastParams.ClientReferenceID == nil || *stripeClient.lastParams.ClientReferenceID != "7" {
		t.Fatal("expected client reference id to contain user id")
	}
	if stripeClient.lastParams.Metadata["userId"] != "7" {
		t.Fatal("expected metadata userId to contain authenticated user id")
	}
	if stripeClient.lastParams.LineItems[0].PriceData.UnitAmount == nil || *stripeClient.lastParams.LineItems[0].PriceData.UnitAmount != 5000 {
		t.Fatal("expected requested amount to be sent to stripe")
	}
	if len(stripeClient.lastParams.LineItems) != 2 {
		t.Fatalf("expected 2 line items, got %d", len(stripeClient.lastParams.LineItems))
	}
	if stripeClient.lastParams.LineItems[1].PriceData.UnitAmount == nil || *stripeClient.lastParams.LineItems[1].PriceData.UnitAmount != 181 {
		t.Fatalf("expected processing fee line item amount 181, got %v", stripeClient.lastParams.LineItems[1].PriceData.UnitAmount)
	}
	if stripeClient.lastParams.CustomerEmail == nil || *stripeClient.lastParams.CustomerEmail != "player@example.com" {
		t.Fatal("expected checkout session to prefill customer email")
	}
	if stripeClient.lastParams.Metadata["principalAmount"] != "5000" {
		t.Fatal("expected metadata principalAmount to contain requested amount")
	}
	if stripeClient.lastParams.Metadata["processingFeeAmount"] != "181" {
		t.Fatal("expected metadata processingFeeAmount to contain calculated fee")
	}
	if stripeClient.lastParams.Metadata["totalChargeAmount"] != "5181" {
		t.Fatal("expected metadata totalChargeAmount to contain gross charge")
	}
	if resp.Amount != 5000 {
		t.Fatalf("expected response amount 5000, got %d", resp.Amount)
	}
}

func TestCreateCheckoutSession_RejectsAmountGreaterThanFeeRemainder(t *testing.T) {
	feeRemainder := int32(2500)
	userRepo := &MockUserRepo{mockUserDetailedResponse: models.UserResponse{ID: 7, Email: "player@example.com", FeeRemainder: &feeRemainder}}
	stripeClient := &mockStripeCheckoutCreator{}
	svc := newPaymentTestService(&mockPaymentRepo{}, userRepo, nil, stripeClient, paymentTestConfig())

	_, err := svc.CreateCheckoutSession(context.Background(), 7, "idem-123", 5000)
	if err == nil || err.Error() != "amount exceeds fee remainder" {
		t.Fatalf("expected fee remainder validation error, got %v", err)
	}
	if stripeClient.createCalled {
		t.Fatal("did not expect stripe session creation when amount exceeds fee remainder")
	}
}

func TestCreateCheckoutSession_RejectsNonPositiveAmount(t *testing.T) {
	feeRemainder := int32(15000)
	userRepo := &MockUserRepo{mockUserDetailedResponse: models.UserResponse{ID: 7, Email: "player@example.com", FeeRemainder: &feeRemainder}}
	stripeClient := &mockStripeCheckoutCreator{}
	svc := newPaymentTestService(&mockPaymentRepo{}, userRepo, nil, stripeClient, paymentTestConfig())

	_, err := svc.CreateCheckoutSession(context.Background(), 7, "idem-123", 0)
	if err == nil || err.Error() != "amount must be greater than 0" {
		t.Fatalf("expected amount validation error, got %v", err)
	}
}

func TestHandleStripeWebhook_CompletedCreatesPaymentAndAppliesFee(t *testing.T) {
	repo := &mockPaymentRepo{getPaymentByTransactionErr: pgx.ErrNoRows}
	userRepo := &MockUserRepo{}
	stripeClient := &mockStripeCheckoutCreator{}
	svc := newPaymentTestService(repo, userRepo, nil, stripeClient, paymentTestConfig())

	payload, sig := signedStripeEventPayload(t, svc.cfg.StripeWebhookSecret, stripe.CheckoutSession{
		ID:                "cs_test_paid",
		AmountTotal:       15000,
		ClientReferenceID: "44",
		Metadata:          map[string]string{"userId": "44", "principalAmount": "14000"},
	}, stripe.EventTypeCheckoutSessionCompleted)

	err := svc.HandleStripeWebhook(context.Background(), payload, sig)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if !repo.createCompletedCalled {
		t.Fatal("expected completed payment path to be used")
	}
	if repo.createPaymentCalled {
		t.Fatal("did not expect non-completed payment insert path for completed event")
	}
	if repo.lastCreateCompletedReq.UserID != 44 {
		t.Fatalf("expected user id 44, got %d", repo.lastCreateCompletedReq.UserID)
	}
	if repo.lastCreateCompletedReq.StripeID != "cs_test_paid" {
		t.Fatalf("expected transaction id cs_test_paid, got %q", repo.lastCreateCompletedReq.StripeID)
	}
	if repo.lastCreateCompletedReq.Status != "completed" {
		t.Fatalf("expected completed status, got %q", repo.lastCreateCompletedReq.Status)
	}
	if repo.lastCreateCompletedReq.Amount != 14000 {
		t.Fatalf("expected principal amount 14000, got %d", repo.lastCreateCompletedReq.Amount)
	}
	if repo.lastCreateCompletedReq.Tax != 0 {
		t.Fatalf("expected tax amount 0, got %d", repo.lastCreateCompletedReq.Tax)
	}
}

func TestHandleStripeWebhook_DuplicateTransactionIsIgnored(t *testing.T) {
	repo := &mockPaymentRepo{getPaymentByTransactionResult: models.PaymentResponse{ID: 1, TransactionID: "cs_test_paid"}}
	userRepo := &MockUserRepo{}
	stripeClient := &mockStripeCheckoutCreator{}
	svc := newPaymentTestService(repo, userRepo, nil, stripeClient, paymentTestConfig())

	payload, sig := signedStripeEventPayload(t, svc.cfg.StripeWebhookSecret, stripe.CheckoutSession{
		ID:                "cs_test_paid",
		AmountTotal:       15000,
		ClientReferenceID: "44",
		Metadata:          map[string]string{"userId": "44", "principalAmount": "14000"},
	}, stripe.EventTypeCheckoutSessionCompleted)

	err := svc.HandleStripeWebhook(context.Background(), payload, sig)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if repo.createPaymentCalled {
		t.Fatal("expected duplicate webhook delivery to skip insert")
	}
	if repo.createCompletedCalled {
		t.Fatal("expected duplicate webhook delivery to skip completed insert path")
	}
}

func TestHandleStripeWebhook_InvalidSignatureFails(t *testing.T) {
	repo := &mockPaymentRepo{}
	userRepo := &MockUserRepo{}
	stripeClient := &mockStripeCheckoutCreator{}
	svc := newPaymentTestService(repo, userRepo, nil, stripeClient, paymentTestConfig())

	payload, _ := signedStripeEventPayload(t, svc.cfg.StripeWebhookSecret, stripe.CheckoutSession{
		ID:                "cs_test_paid",
		AmountTotal:       15000,
		ClientReferenceID: "44",
		Metadata:          map[string]string{"userId": "44", "principalAmount": "14000"},
	}, stripe.EventTypeCheckoutSessionCompleted)

	err := svc.HandleStripeWebhook(context.Background(), payload, "t=1,v1=bad")
	if err == nil {
		t.Fatal("expected invalid signature to fail")
	}
	if repo.createPaymentCalled {
		t.Fatal("did not expect payment insert on invalid signature")
	}
	if repo.createCompletedCalled {
		t.Fatal("did not expect completed payment insert on invalid signature")
	}
}

func TestHandleStripeWebhook_FailedCreatesPaymentWithoutApplyingFee(t *testing.T) {
	repo := &mockPaymentRepo{getPaymentByTransactionErr: pgx.ErrNoRows}
	svc := newPaymentTestService(repo, &MockUserRepo{}, nil, &mockStripeCheckoutCreator{}, paymentTestConfig())

	payload, sig := signedStripeEventPayload(t, svc.cfg.StripeWebhookSecret, stripe.CheckoutSession{
		ID:                "cs_test_failed",
		AmountTotal:       15000,
		ClientReferenceID: "44",
		Metadata:          map[string]string{"userId": "44", "principalAmount": "14000"},
	}, stripe.EventTypeCheckoutSessionExpired)

	err := svc.HandleStripeWebhook(context.Background(), payload, sig)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if !repo.createPaymentCalled {
		t.Fatal("expected failed payment record to be inserted")
	}
	if repo.createCompletedCalled {
		t.Fatal("did not expect fee application path for failed/expired event")
	}
	if repo.lastCreatePaymentReq.Status != "failed" {
		t.Fatalf("expected failed status, got %q", repo.lastCreatePaymentReq.Status)
	}
	if repo.lastCreatePaymentReq.Amount != 14000 {
		t.Fatalf("expected principal amount 14000, got %d", repo.lastCreatePaymentReq.Amount)
	}
	if repo.lastCreatePaymentReq.Tax != 0 {
		t.Fatalf("expected tax amount 0, got %d", repo.lastCreatePaymentReq.Tax)
	}
}

func TestHandleStripeWebhook_CompletedSendsReceiptEmail(t *testing.T) {
	repo := &mockPaymentRepo{getPaymentByTransactionErr: pgx.ErrNoRows}
	userRepo := &MockUserRepo{mockUserDetailedResponse: models.UserResponse{ID: 44, Email: "player@example.com", FirstName: "Pat"}}
	emailSvc := &mockPaymentEmailService{}
	svc := newPaymentTestService(repo, userRepo, emailSvc, &mockStripeCheckoutCreator{}, paymentTestConfig())

	payload, sig := signedStripeEventPayload(t, svc.cfg.StripeWebhookSecret, stripe.CheckoutSession{
		ID:                "cs_test_paid",
		AmountSubtotal:    15000,
		AmountTotal:       15000,
		ClientReferenceID: "44",
		Metadata:          map[string]string{"userId": "44", "principalAmount": "14000"},
	}, stripe.EventTypeCheckoutSessionCompleted)

	err := svc.HandleStripeWebhook(context.Background(), payload, sig)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if len(emailSvc.requests) != 1 {
		t.Fatalf("expected one receipt email, got %d", len(emailSvc.requests))
	}
	request := emailSvc.requests[0]
	if request.Subject != "Thank you for your payment!" {
		t.Fatalf("unexpected subject: %q", request.Subject)
	}
	if len(request.Destination) != 1 || request.Destination[0] != "player@example.com" {
		t.Fatalf("unexpected destination: %#v", request.Destination)
	}
	if !strings.Contains(request.Content, "Pat") {
		t.Fatal("expected receipt email to include first name")
	}
	if !strings.Contains(request.Content, "USD 150.00") {
		t.Fatal("expected receipt email to include formatted amount")
	}
	if !strings.Contains(request.Content, "cs_test_paid") {
		t.Fatal("expected receipt email to include transaction id")
	}
}

func TestHandleStripeWebhook_FailedSendsSupportAlertEmail(t *testing.T) {
	repo := &mockPaymentRepo{getPaymentByTransactionErr: pgx.ErrNoRows}
	emailSvc := &mockPaymentEmailService{}
	svc := newPaymentTestService(repo, &MockUserRepo{}, emailSvc, &mockStripeCheckoutCreator{}, paymentTestConfig())

	payload, sig := signedStripeEventPayload(t, svc.cfg.StripeWebhookSecret, stripe.CheckoutSession{
		ID:                "cs_test_failed",
		AmountSubtotal:    15000,
		AmountTotal:       15000,
		ClientReferenceID: "44",
		Metadata:          map[string]string{"userId": "44", "principalAmount": "14000"},
	}, stripe.EventTypeCheckoutSessionExpired)

	err := svc.HandleStripeWebhook(context.Background(), payload, sig)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if len(emailSvc.requests) != 1 {
		t.Fatalf("expected one support email, got %d", len(emailSvc.requests))
	}
	request := emailSvc.requests[0]
	if request.Subject != "FCABL payment transaction failed" {
		t.Fatalf("unexpected subject: %q", request.Subject)
	}
	if len(request.Destination) != 1 || request.Destination[0] != "support@fcabl.com" {
		t.Fatalf("unexpected destination: %#v", request.Destination)
	}
	if !strings.Contains(request.Content, "evt_test_123") {
		t.Fatal("expected support email to include event id")
	}
	if !strings.Contains(request.Content, "checkout.session.expired") {
		t.Fatal("expected support email to include event type")
	}
	if !strings.Contains(request.Content, "cs_test_failed") {
		t.Fatal("expected support email to include transaction id")
	}
}

func TestHandleStripeWebhook_DuplicateDoesNotSendEmail(t *testing.T) {
	repo := &mockPaymentRepo{getPaymentByTransactionResult: models.PaymentResponse{ID: 1, TransactionID: "cs_test_paid"}}
	emailSvc := &mockPaymentEmailService{}
	svc := newPaymentTestService(repo, &MockUserRepo{}, emailSvc, &mockStripeCheckoutCreator{}, paymentTestConfig())

	payload, sig := signedStripeEventPayload(t, svc.cfg.StripeWebhookSecret, stripe.CheckoutSession{
		ID:                "cs_test_paid",
		AmountSubtotal:    15000,
		AmountTotal:       15000,
		ClientReferenceID: "44",
		Metadata:          map[string]string{"userId": "44", "principalAmount": "14000"},
	}, stripe.EventTypeCheckoutSessionCompleted)

	err := svc.HandleStripeWebhook(context.Background(), payload, sig)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if len(emailSvc.requests) != 0 {
		t.Fatalf("expected no emails on duplicate webhook, got %d", len(emailSvc.requests))
	}
}

func TestHandleStripeWebhook_InvalidSignatureDoesNotSendEmail(t *testing.T) {
	repo := &mockPaymentRepo{}
	emailSvc := &mockPaymentEmailService{}
	svc := newPaymentTestService(repo, &MockUserRepo{}, emailSvc, &mockStripeCheckoutCreator{}, paymentTestConfig())

	payload, _ := signedStripeEventPayload(t, svc.cfg.StripeWebhookSecret, stripe.CheckoutSession{
		ID:                "cs_test_paid",
		AmountSubtotal:    15000,
		AmountTotal:       15000,
		ClientReferenceID: "44",
		Metadata:          map[string]string{"userId": "44", "principalAmount": "14000"},
	}, stripe.EventTypeCheckoutSessionCompleted)

	err := svc.HandleStripeWebhook(context.Background(), payload, "t=1,v1=bad")
	if err == nil {
		t.Fatal("expected invalid signature to fail")
	}
	if len(emailSvc.requests) != 0 {
		t.Fatalf("expected no emails on invalid signature, got %d", len(emailSvc.requests))
	}
}

func TestHandleStripeWebhook_EmailFailureIsNonFatal(t *testing.T) {
	repo := &mockPaymentRepo{getPaymentByTransactionErr: pgx.ErrNoRows}
	userRepo := &MockUserRepo{mockUserDetailedResponse: models.UserResponse{ID: 44, Email: "player@example.com", FirstName: "Pat"}}
	emailSvc := &mockPaymentEmailService{sendErr: errors.New("smtp down")}
	svc := newPaymentTestService(repo, userRepo, emailSvc, &mockStripeCheckoutCreator{}, paymentTestConfig())

	payload, sig := signedStripeEventPayload(t, svc.cfg.StripeWebhookSecret, stripe.CheckoutSession{
		ID:                "cs_test_paid",
		AmountSubtotal:    15000,
		AmountTotal:       15000,
		ClientReferenceID: "44",
		Metadata:          map[string]string{"userId": "44", "principalAmount": "14000"},
	}, stripe.EventTypeCheckoutSessionCompleted)

	err := svc.HandleStripeWebhook(context.Background(), payload, sig)
	if err != nil {
		t.Fatalf("expected webhook handling success even when email fails, got %v", err)
	}
	if len(emailSvc.requests) != 1 {
		t.Fatalf("expected one attempted email, got %d", len(emailSvc.requests))
	}
}

func TestExtractStripeUserID_FallsBackToMetadata(t *testing.T) {
	userID, err := extractStripeUserID(stripe.CheckoutSession{Metadata: map[string]string{"userId": "12"}})
	if err != nil {
		t.Fatalf("expected metadata fallback to work, got %v", err)
	}
	if userID != 12 {
		t.Fatalf("expected user id 12, got %d", userID)
	}
}

func TestExtractStripePrincipalAmount_FromMetadata(t *testing.T) {
	amount, err := extractStripePrincipalAmount(stripe.CheckoutSession{Metadata: map[string]string{"principalAmount": "12345"}})
	if err != nil {
		t.Fatalf("expected metadata principal amount to parse, got %v", err)
	}
	if amount != 12345 {
		t.Fatalf("expected principal amount 12345, got %d", amount)
	}
}

func TestCalculateStripeChargeAmounts_UsesNetToGrossFormula(t *testing.T) {
	totalChargeAmount, processingFeeAmount, err := calculateStripeChargeAmounts(10000)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if totalChargeAmount != 10330 {
		t.Fatalf("expected total charge amount 10330, got %d", totalChargeAmount)
	}
	if processingFeeAmount != 330 {
		t.Fatalf("expected processing fee amount 330, got %d", processingFeeAmount)
	}
}

func TestHandleStripeWebhook_MissingUserIDFails(t *testing.T) {
	repo := &mockPaymentRepo{getPaymentByTransactionErr: pgx.ErrNoRows}
	svc := newPaymentTestService(repo, &MockUserRepo{}, nil, &mockStripeCheckoutCreator{}, paymentTestConfig())

	payload, sig := signedStripeEventPayload(t, svc.cfg.StripeWebhookSecret, stripe.CheckoutSession{
		ID:          "cs_missing_user",
		AmountTotal: 15000,
	}, stripe.EventTypeCheckoutSessionCompleted)

	err := svc.HandleStripeWebhook(context.Background(), payload, sig)
	if err == nil {
		t.Fatal("expected missing user id to fail")
	}
	if repo.createPaymentCalled {
		t.Fatal("did not expect payment insert when user id is missing")
	}
}
