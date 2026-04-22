package handlers

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-gonic/gin"
)

type mockPaymentService struct {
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
	checkoutSessionResult         models.CheckoutSessionResponse
	checkoutSessionErr            error
	handleWebhookErr              error
	updatePaymentStatusErr        error
	deletePaymentErr              error
	lastCheckoutUserID            int64
	lastCheckoutIdempotencyKey    string
	lastCheckoutAmount            int32
	lastWebhookPayload            []byte
	lastWebhookSignature          string
}

func (m *mockPaymentService) ListPayments(ctx context.Context) ([]models.PaymentResponse, error) {
	return m.listPaymentsResult, m.listPaymentsErr
}

func (m *mockPaymentService) GetPaymentByID(ctx context.Context, id int64) (models.PaymentResponse, error) {
	return m.getPaymentByIDResult, m.getPaymentByIDErr
}

func (m *mockPaymentService) GetPaymentByTransactionID(ctx context.Context, transactionID string) (models.PaymentResponse, error) {
	return m.getPaymentByTransactionResult, m.getPaymentByTransactionErr
}

func (m *mockPaymentService) ListPaymentsByUser(ctx context.Context, userID int64) ([]models.PaymentResponse, error) {
	return m.listPaymentsByUserResult, m.listPaymentsByUserErr
}

func (m *mockPaymentService) ListPaymentsByStatus(ctx context.Context, status string) ([]models.PaymentResponse, error) {
	return m.listPaymentsByStatusResult, m.listPaymentsByStatusErr
}

func (m *mockPaymentService) CreatePayment(ctx context.Context, req models.CreatePaymentRequest) (models.PaymentResponse, error) {
	return m.createPaymentResult, m.createPaymentErr
}

func (m *mockPaymentService) CreateCheckoutSession(ctx context.Context, userID int64, idempotencyKey string, amount int32) (models.CheckoutSessionResponse, error) {
	m.lastCheckoutUserID = userID
	m.lastCheckoutIdempotencyKey = idempotencyKey
	m.lastCheckoutAmount = amount
	return m.checkoutSessionResult, m.checkoutSessionErr
}

func (m *mockPaymentService) HandleStripeWebhook(ctx context.Context, payload []byte, signature string) error {
	m.lastWebhookPayload = append([]byte(nil), payload...)
	m.lastWebhookSignature = signature
	return m.handleWebhookErr
}

func (m *mockPaymentService) UpdatePaymentStatus(ctx context.Context, id int64, status string) error {
	return m.updatePaymentStatusErr
}

func (m *mockPaymentService) DeletePayment(ctx context.Context, id int64) error {
	return m.deletePaymentErr
}

func setupPaymentRouter(paymentSvc *mockPaymentService) *gin.Engine {
	h := NewPaymentHandler(paymentSvc)
	r := gin.New()

	protected := r.Group("/api/payment")
	protected.Use(func(c *gin.Context) {
		if userID := c.GetHeader("X-Test-User-ID"); userID != "" {
			var parsed int64
			for _, ch := range userID {
				parsed = parsed*10 + int64(ch-'0')
			}
			c.Set("userID", parsed)
		}
		c.Next()
	})
	protected.POST("/checkout-session", h.CreateCheckoutSession)

	public := r.Group("/api/payment")
	public.POST("/webhook/stripe", h.StripeWebhook)
	public.GET("", h.ListPayments)
	public.PUT("/:id", h.UpdatePaymentStatus)

	return r
}

func TestCreateCheckoutSessionHandler_UsesAuthenticatedUser(t *testing.T) {
	svc := &mockPaymentService{checkoutSessionResult: models.CheckoutSessionResponse{CheckoutSessionID: "cs_test_123", CheckoutURL: "https://checkout.stripe.com/c/pay/cs_test_123"}}
	r := setupPaymentRouter(svc)

	body, _ := json.Marshal(models.CreateCheckoutSessionRequest{IdempotencyKey: "idem-123", Amount: 5000})
	req := httptest.NewRequest(http.MethodPost, "/api/payment/checkout-session", bytes.NewBuffer(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Test-User-ID", "42")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d: %s", w.Code, w.Body.String())
	}
	if svc.lastCheckoutUserID != 42 {
		t.Fatalf("expected authenticated user id 42, got %d", svc.lastCheckoutUserID)
	}
	if svc.lastCheckoutIdempotencyKey != "idem-123" {
		t.Fatalf("expected idempotency key to be forwarded, got %q", svc.lastCheckoutIdempotencyKey)
	}
	if svc.lastCheckoutAmount != 5000 {
		t.Fatalf("expected amount to be forwarded, got %d", svc.lastCheckoutAmount)
	}
}

func TestCreateCheckoutSessionHandler_RequiresAuthentication(t *testing.T) {
	r := setupPaymentRouter(&mockPaymentService{})
	body, _ := json.Marshal(models.CreateCheckoutSessionRequest{IdempotencyKey: "idem-123", Amount: 5000})
	req := httptest.NewRequest(http.MethodPost, "/api/payment/checkout-session", bytes.NewBuffer(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", w.Code)
	}
}

func TestCreateCheckoutSessionHandler_InvalidBodyReturns400(t *testing.T) {
	r := setupPaymentRouter(&mockPaymentService{})
	req := httptest.NewRequest(http.MethodPost, "/api/payment/checkout-session", bytes.NewBufferString(`{"idempotencyKey":""}`))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Test-User-ID", "42")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
}

func TestCreateCheckoutSessionHandler_MissingAmountReturns400(t *testing.T) {
	r := setupPaymentRouter(&mockPaymentService{})
	req := httptest.NewRequest(http.MethodPost, "/api/payment/checkout-session", bytes.NewBufferString(`{"idempotencyKey":"idem-123"}`))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Test-User-ID", "42")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
}

func TestStripeWebhookHandler_PassesPayloadAndSignature(t *testing.T) {
	svc := &mockPaymentService{}
	r := setupPaymentRouter(svc)
	req := httptest.NewRequest(http.MethodPost, "/api/payment/webhook/stripe", bytes.NewBufferString(`{"id":"evt_123"}`))
	req.Header.Set("Stripe-Signature", "t=1,v1=abc")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
	if string(svc.lastWebhookPayload) != `{"id":"evt_123"}` {
		t.Fatalf("expected raw webhook payload to be forwarded, got %q", string(svc.lastWebhookPayload))
	}
	if svc.lastWebhookSignature != "t=1,v1=abc" {
		t.Fatalf("expected stripe signature to be forwarded, got %q", svc.lastWebhookSignature)
	}
}

func TestStripeWebhookHandler_ServiceErrorReturns400(t *testing.T) {
	svc := &mockPaymentService{handleWebhookErr: errors.New("invalid signature")}
	r := setupPaymentRouter(svc)
	req := httptest.NewRequest(http.MethodPost, "/api/payment/webhook/stripe", bytes.NewBufferString(`{"id":"evt_123"}`))
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
	if !contains(w.Body.String(), "invalid signature") {
		t.Fatalf("expected webhook error in response, got %s", w.Body.String())
	}
}

func TestListPaymentsHandler_InvalidStatusReturns400(t *testing.T) {
	svc := &mockPaymentService{listPaymentsByStatusErr: errors.New("invalid status")}
	r := setupPaymentRouter(svc)
	req := httptest.NewRequest(http.MethodGet, "/api/payment?status=unknown", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
}

func TestListPaymentsHandler_ShortErrorDoesNotPanic(t *testing.T) {
	svc := &mockPaymentService{listPaymentsByStatusErr: errors.New("bad")}
	r := setupPaymentRouter(svc)
	req := httptest.NewRequest(http.MethodGet, "/api/payment?status=unknown", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500, got %d", w.Code)
	}
	if !strings.Contains(w.Body.String(), "Failed to fetch payments") {
		t.Fatalf("expected generic error response, got %s", w.Body.String())
	}
}

func TestUpdatePaymentStatusHandler_InvalidStatusReturns400(t *testing.T) {
	svc := &mockPaymentService{updatePaymentStatusErr: errors.New("invalid status")}
	r := setupPaymentRouter(svc)
	req := httptest.NewRequest(http.MethodPut, "/api/payment/12", bytes.NewBufferString(`{"id":12,"status":"unknown"}`))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
}

func TestUpdatePaymentStatusHandler_ShortErrorDoesNotPanic(t *testing.T) {
	svc := &mockPaymentService{updatePaymentStatusErr: errors.New("bad")}
	r := setupPaymentRouter(svc)
	req := httptest.NewRequest(http.MethodPut, "/api/payment/12", bytes.NewBufferString(`{"id":12,"status":"unknown"}`))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500, got %d", w.Code)
	}
	if !strings.Contains(w.Body.String(), "Failed to update payment status") {
		t.Fatalf("expected generic error response, got %s", w.Body.String())
	}
}

var _ service.PaymentService = (*mockPaymentService)(nil)
