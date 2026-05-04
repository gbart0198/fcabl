package handlers

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
)

// ---------------------------------------------------------------------------
// Mock: AuthService
// ---------------------------------------------------------------------------

type mockAuthService struct {
	registerResult               models.AuthResponse
	registerErr                  error
	loginResult                  models.AuthResponse
	loginErr                     error
	verifyTokenResult            models.UserResponse
	verifyTokenErr               error
	getRefreshTokenResult        models.RefreshTokenResponse
	getRefreshTokenErr           error
	createRefreshTokenResult     models.RefreshTokenResponse
	createRefreshTokenErr        error
	createNextRefreshTokenResult models.RefreshTokenResponse
	createNextRefreshTokenErr    error
	invalidateFamilyErr          error
	generateAccessTokenResult    models.AuthResponse
	generateAccessTokenErr       error
	requestPasswordResetResult   string
	requestPasswordResetErr      error
	resetPasswordErr             error
	googleLoginResult            models.AuthResponse
	googleLoginErr               error
	generateAccessTokenCalled    bool
}

func (m *mockAuthService) Register(ctx context.Context, req models.RegisterRequest) (models.AuthResponse, error) {
	return m.registerResult, m.registerErr
}
func (m *mockAuthService) Login(ctx context.Context, req models.LoginRequest) (models.AuthResponse, error) {
	return m.loginResult, m.loginErr
}
func (m *mockAuthService) VerifyToken(ctx context.Context, token string) (models.UserResponse, error) {
	return m.verifyTokenResult, m.verifyTokenErr
}
func (m *mockAuthService) GetRefreshToken(ctx context.Context, token string) (models.RefreshTokenResponse, error) {
	return m.getRefreshTokenResult, m.getRefreshTokenErr
}
func (m *mockAuthService) CreateRefreshToken(ctx context.Context, userID int64, token string, expiresAt time.Time) (models.RefreshTokenResponse, error) {
	return m.createRefreshTokenResult, m.createRefreshTokenErr
}
func (m *mockAuthService) CreateNextRefreshToken(ctx context.Context, userID int64, token string, expiresAt time.Time, prevTokenID int64) (models.RefreshTokenResponse, error) {
	return m.createNextRefreshTokenResult, m.createNextRefreshTokenErr
}
func (m *mockAuthService) InvalidateRefreshTokenFamily(ctx context.Context, tokenID int64) error {
	return m.invalidateFamilyErr
}
func (m *mockAuthService) InvalidateRefreshTokensByUserID(ctx context.Context, userID int64) error {
	return nil
}
func (m *mockAuthService) GenerateAccessToken(ctx context.Context, user models.UserResponse) (models.AuthResponse, error) {
	m.generateAccessTokenCalled = true
	return m.generateAccessTokenResult, m.generateAccessTokenErr
}
func (m *mockAuthService) RequestPasswordReset(ctx context.Context, email string) (string, error) {
	return m.requestPasswordResetResult, m.requestPasswordResetErr
}
func (m *mockAuthService) ResetPassword(ctx context.Context, token string, newPassword string) error {
	return m.resetPasswordErr
}
func (m *mockAuthService) GoogleLogin(ctx context.Context, googleID, email, firstName, lastName string, emailVerified bool) (models.AuthResponse, error) {
	return m.googleLoginResult, m.googleLoginErr
}

// ---------------------------------------------------------------------------
// Mock: UserService (only GetUserByID is exercised by the handler)
// ---------------------------------------------------------------------------

type mockUserService struct {
	getUserByIDResult models.UserResponse
	getUserByIDErr    error
}

func (m *mockUserService) ListUsers(ctx context.Context) ([]models.UserResponse, error) {
	return nil, nil
}
func (m *mockUserService) ListUsersSimple(ctx context.Context) ([]models.UserResponse, error) {
	return nil, nil
}
func (m *mockUserService) GetUserByID(ctx context.Context, userID int64) (models.UserResponse, error) {
	return m.getUserByIDResult, m.getUserByIDErr
}
func (m *mockUserService) GetUserByEmail(ctx context.Context, email string) (models.UserResponse, error) {
	return models.UserResponse{}, nil
}
func (m *mockUserService) CreateUser(ctx context.Context, user models.CreateUserRequest) (models.UserResponse, error) {
	return models.UserResponse{}, nil
}
func (m *mockUserService) UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error {
	return nil
}
func (m *mockUserService) PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error {
	return nil
}
func (m *mockUserService) DeleteUser(ctx context.Context, userID int64) error { return nil }

// ---------------------------------------------------------------------------
// Mock: EmailVerificationService
// ---------------------------------------------------------------------------

type mockEmailVerificationService struct {
	createAndSendErr error
	resendErr        error
	verifyEmailErr   error
}

func (m *mockEmailVerificationService) CreateAndSendVerification(ctx context.Context, userID int64, email, firstName string) error {
	return m.createAndSendErr
}

func (m *mockEmailVerificationService) ResendVerification(ctx context.Context, userID int64, email, firstName string) error {
	return m.resendErr
}

func (m *mockEmailVerificationService) VerifyEmail(ctx context.Context, token string) error {
	return m.verifyEmailErr
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

func init() {
	gin.SetMode(gin.TestMode)
}

func testConfig() *config.Config {
	return &config.Config{
		JWTExpirationMinutes:       15,
		RefreshTokenExpirationDays: 7,
		FrontendURL:                "http://localhost:5173",
		SecureCookies:              true,
	}
}

func setupRouter(authSvc *mockAuthService, userSvc *mockUserService) *gin.Engine {
	h := NewAuthHandler(authSvc, userSvc, &mockEmailVerificationService{}, testConfig())
	r := gin.New()
	auth := r.Group("/api/auth")
	{
		auth.POST("/register", h.Register)
		auth.POST("/login", h.Login)
		auth.POST("/logout", h.Logout)
		auth.GET("/verify", h.VerifyToken)
		auth.POST("/refresh", h.RefreshAccessToken)
		auth.POST("/password-reset/request", h.RequestPasswordReset)
		auth.POST("/password-reset/confirm", h.ResetPassword)
	}
	return r
}

func setupProtectedAuthRouter(authSvc *mockAuthService, userSvc *mockUserService, emailSvc *mockEmailVerificationService) *gin.Engine {
	h := NewAuthHandler(authSvc, userSvc, emailSvc, testConfig())
	r := gin.New()
	auth := r.Group("/api/auth")
	auth.Use(func(c *gin.Context) {
		if userID := c.GetHeader("X-Test-User-ID"); userID != "" {
			var parsed int64
			for _, ch := range userID {
				parsed = parsed*10 + int64(ch-'0')
			}
			c.Set("userID", parsed)
		}
		if role := c.GetHeader("X-Test-User-Role"); role != "" {
			c.Set("userRole", role)
		}
		c.Next()
	})
	auth.POST("/resend-verification", h.ResendVerification)
	return r
}

func postJSON(r *gin.Engine, path string, body any, cookies ...*http.Cookie) *httptest.ResponseRecorder {
	b, _ := json.Marshal(body)
	req := httptest.NewRequest(http.MethodPost, path, bytes.NewBuffer(b))
	req.Header.Set("Content-Type", "application/json")
	for _, c := range cookies {
		req.AddCookie(c)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func postJSONWithHeaders(r *gin.Engine, path string, body any, headers map[string]string, cookies ...*http.Cookie) *httptest.ResponseRecorder {
	b, _ := json.Marshal(body)
	req := httptest.NewRequest(http.MethodPost, path, bytes.NewBuffer(b))
	req.Header.Set("Content-Type", "application/json")
	for key, value := range headers {
		req.Header.Set(key, value)
	}
	for _, c := range cookies {
		req.AddCookie(c)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func getWithCookie(r *gin.Engine, path string, cookies ...*http.Cookie) *httptest.ResponseRecorder {
	req := httptest.NewRequest(http.MethodGet, path, nil)
	for _, c := range cookies {
		req.AddCookie(c)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func hasCookieNamed(w *httptest.ResponseRecorder, name string) bool {
	for _, h := range w.Result().Cookies() {
		if h.Name == name {
			return true
		}
	}
	return false
}

func cookieValue(w *httptest.ResponseRecorder, name string) string {
	for _, c := range w.Result().Cookies() {
		if c.Name == name {
			return c.Value
		}
	}
	return ""
}

// ---------------------------------------------------------------------------
// Register handler tests
// ---------------------------------------------------------------------------

func TestRegisterHandler_Success_Returns200WithUserAndCookies(t *testing.T) {
	role := "player"
	authSvc := &mockAuthService{
		registerResult:           models.AuthResponse{Token: "jwt.tok", User: models.UserResponse{ID: 1, Email: "alice@example.com", Role: &role}},
		createRefreshTokenResult: models.RefreshTokenResponse{ID: 10, UserID: 1},
	}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/register", map[string]string{
		"firstName":   "Alice",
		"lastName":    "Smith",
		"email":       "alice@example.com",
		"phoneNumber": "+12345678901",
		"password":    "password123",
	})

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d — body: %s", w.Code, w.Body.String())
	}
	if !hasCookieNamed(w, "auth_token") {
		t.Error("expected auth_token cookie to be set")
	}
	if !hasCookieNamed(w, "refresh_token") {
		t.Error("expected refresh_token cookie to be set")
	}
	// auth_token must be non-empty
	if cookieValue(w, "auth_token") == "" {
		t.Error("auth_token cookie must not be empty")
	}
	// Response body must contain user data, not the raw token
	var resp map[string]any
	_ = json.Unmarshal(w.Body.Bytes(), &resp)
	data, ok := resp["data"].(map[string]any)
	if !ok {
		t.Fatalf("expected response to have 'data' key, got: %s", w.Body.String())
	}
	if _, ok := data["user"]; !ok {
		t.Error("response data must contain 'user'")
	}
}

func TestRegisterHandler_InvalidBody_Returns400(t *testing.T) {
	authSvc := &mockAuthService{}
	r := setupRouter(authSvc, &mockUserService{})

	// Missing required fields.
	w := postJSON(r, "/api/auth/register", map[string]string{
		"email": "notvalid",
	})

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d", w.Code)
	}
}

func TestRegisterHandler_ServiceError_Returns500(t *testing.T) {
	authSvc := &mockAuthService{registerErr: errors.New("registration failed")}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/register", map[string]string{
		"firstName":   "Bob",
		"lastName":    "Jones",
		"email":       "bob@example.com",
		"phoneNumber": "+12345678901",
		"password":    "password123",
	})

	if w.Code != http.StatusInternalServerError {
		t.Errorf("expected 500, got %d", w.Code)
	}
}

func TestRegisterHandler_RefreshTokenCreationError_Returns500(t *testing.T) {
	role := "player"
	authSvc := &mockAuthService{
		registerResult:        models.AuthResponse{Token: "tok", User: models.UserResponse{ID: 1, Email: "x@x.com", Role: &role}},
		createRefreshTokenErr: errors.New("db insert failed"),
	}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/register", map[string]string{
		"firstName":   "Xena",
		"lastName":    "Yolanda",
		"email":       "x@x.com",
		"phoneNumber": "+12345678901",
		"password":    "password123",
	})

	if w.Code != http.StatusInternalServerError {
		t.Errorf("expected 500 when refresh token creation fails, got %d", w.Code)
	}
}

// BUG: duplicate email currently returns 500 instead of 409.
// This test documents the current (incorrect) behaviour.
func TestRegisterHandler_DuplicateEmail_CurrentlyReturns500(t *testing.T) {
	authSvc := &mockAuthService{registerErr: errors.New("email already registered")}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/register", map[string]string{
		"firstName":   "Dup",
		"lastName":    "User",
		"email":       "dup@example.com",
		"phoneNumber": "+12345678901",
		"password":    "password123",
	})

	// BUG (auth_handler.go:49): should be 409, currently 500.
	if w.Code != http.StatusInternalServerError {
		t.Errorf("expected 500 (known bug: should be 409), got %d", w.Code)
	}
}

// ---------------------------------------------------------------------------
// Login handler tests
// ---------------------------------------------------------------------------

func TestLoginHandler_Success_Returns200WithCookies(t *testing.T) {
	role := "player"
	authSvc := &mockAuthService{
		loginResult:              models.AuthResponse{Token: "login.jwt", User: models.UserResponse{ID: 2, Email: "bob@example.com", Role: &role}},
		createRefreshTokenResult: models.RefreshTokenResponse{ID: 20, UserID: 2},
	}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/login", map[string]string{
		"email":    "bob@example.com",
		"password": "correctpassword",
	})

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d — body: %s", w.Code, w.Body.String())
	}
	if !hasCookieNamed(w, "auth_token") {
		t.Error("expected auth_token cookie on login")
	}
	if !hasCookieNamed(w, "refresh_token") {
		t.Error("expected refresh_token cookie on login")
	}
}

func TestLoginHandler_InvalidBody_Returns400(t *testing.T) {
	r := setupRouter(&mockAuthService{}, &mockUserService{})

	w := postJSON(r, "/api/auth/login", map[string]string{"email": "notvalid"})

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d", w.Code)
	}
}

func TestLoginHandler_InvalidCredentials_Returns401(t *testing.T) {
	authSvc := &mockAuthService{loginErr: errors.New("invalid credentials")}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/login", map[string]string{
		"email":    "ghost@example.com",
		"password": "wrong",
	})

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d", w.Code)
	}
}

func TestLoginHandler_DBError_Returns500(t *testing.T) {
	authSvc := &mockAuthService{loginErr: errors.New("connection pool exhausted")}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/login", map[string]string{
		"email":    "x@example.com",
		"password": "pw",
	})

	if w.Code != http.StatusInternalServerError {
		t.Errorf("expected 500, got %d", w.Code)
	}
}

func TestLoginHandler_ResponseDoesNotContainPasswordHash(t *testing.T) {
	role := "player"
	authSvc := &mockAuthService{
		loginResult:              models.AuthResponse{Token: "tok", User: models.UserResponse{ID: 3, Email: "carol@example.com", Role: &role}},
		createRefreshTokenResult: models.RefreshTokenResponse{},
	}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/login", map[string]string{
		"email":    "carol@example.com",
		"password": "pw",
	})

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
	body := w.Body.String()
	if contains(body, "password") || contains(body, "hash") || contains(body, "Hash") {
		t.Errorf("response body must not contain password hash, got: %s", body)
	}
}

// ---------------------------------------------------------------------------
// Logout handler tests
// ---------------------------------------------------------------------------

func TestLogoutHandler_NoRefreshCookie_Returns200AndClearsCookies(t *testing.T) {
	r := setupRouter(&mockAuthService{}, &mockUserService{})

	// No refresh_token cookie — handler should still succeed.
	w := postJSON(r, "/api/auth/logout", nil)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}
}

func TestLogoutHandler_ValidToken_InvalidatesAndReturns200(t *testing.T) {
	storedToken := models.RefreshTokenResponse{ID: 5, UserID: 1, Valid: true, ExpiresAt: time.Now().Add(time.Hour)}
	authSvc := &mockAuthService{getRefreshTokenResult: storedToken}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/logout", nil,
		&http.Cookie{Name: "refresh_token", Value: "some-opaque-token"})

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d — body: %s", w.Code, w.Body.String())
	}
}

func TestLogoutHandler_TokenNotFoundInDB_Returns200(t *testing.T) {
	authSvc := &mockAuthService{getRefreshTokenErr: pgx.ErrNoRows}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/logout", nil,
		&http.Cookie{Name: "refresh_token", Value: "unknown-token"})

	if w.Code != http.StatusOK {
		t.Errorf("expected 200 (logout should succeed even for unknown token), got %d", w.Code)
	}
}

func TestLogoutHandler_DBError_Returns500(t *testing.T) {
	authSvc := &mockAuthService{getRefreshTokenErr: errors.New("db connection lost")}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/logout", nil,
		&http.Cookie{Name: "refresh_token", Value: "some-token"})

	if w.Code != http.StatusInternalServerError {
		t.Errorf("expected 500 on DB error, got %d", w.Code)
	}
}

func TestLogoutHandler_ClearsCookies(t *testing.T) {
	r := setupRouter(&mockAuthService{}, &mockUserService{})

	w := postJSON(r, "/api/auth/logout", nil)

	// Both auth_token and refresh_token should be cleared.
	// clearAuthCookies sets MaxAge=-1 which serializes as Max-Age=0 with empty value.
	// Go's http.Response.Cookies() filters out zero-value cookies per RFC, so we
	// must inspect the raw Set-Cookie header directly.
	setCookieHeaders := w.Header().Values("Set-Cookie")
	authCleared := false
	refreshCleared := false
	for _, h := range setCookieHeaders {
		if contains(h, "auth_token=") && (contains(h, "Max-Age=0") || contains(h, "Max-Age=-1")) {
			authCleared = true
		}
		if contains(h, "refresh_token=") && (contains(h, "Max-Age=0") || contains(h, "Max-Age=-1")) {
			refreshCleared = true
		}
	}
	if !authCleared {
		t.Error("expected auth_token cookie to be cleared on logout")
	}
	if !refreshCleared {
		t.Error("expected refresh_token cookie to be cleared on logout")
	}
}

// ---------------------------------------------------------------------------
// VerifyToken handler tests
// ---------------------------------------------------------------------------

func TestVerifyTokenHandler_NoCookie_Returns401(t *testing.T) {
	r := setupRouter(&mockAuthService{}, &mockUserService{})

	w := getWithCookie(r, "/api/auth/verify") // no auth_token cookie

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d", w.Code)
	}
}

func TestVerifyTokenHandler_InvalidToken_Returns401(t *testing.T) {
	authSvc := &mockAuthService{verifyTokenErr: errors.New("invalid or expired token")}
	r := setupRouter(authSvc, &mockUserService{})

	w := getWithCookie(r, "/api/auth/verify",
		&http.Cookie{Name: "auth_token", Value: "bad.token"})

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d", w.Code)
	}
}

func TestVerifyTokenHandler_ValidToken_Returns200WithUser(t *testing.T) {
	role := "player"
	authSvc := &mockAuthService{
		verifyTokenResult: models.UserResponse{ID: 7, Email: "frank@example.com", Role: &role},
	}
	r := setupRouter(authSvc, &mockUserService{})

	w := getWithCookie(r, "/api/auth/verify",
		&http.Cookie{Name: "auth_token", Value: "valid.token"})

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}
}

// ---------------------------------------------------------------------------
// RefreshAccessToken handler tests
// ---------------------------------------------------------------------------

func TestRefreshHandler_NoRefreshCookie_Returns401(t *testing.T) {
	r := setupRouter(&mockAuthService{}, &mockUserService{})

	w := postJSON(r, "/api/auth/refresh", nil) // no cookie

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d", w.Code)
	}
}

func TestRefreshHandler_TokenNotInDB_Returns401(t *testing.T) {
	authSvc := &mockAuthService{getRefreshTokenErr: pgx.ErrNoRows}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/refresh", nil,
		&http.Cookie{Name: "refresh_token", Value: "unknown-token"})

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d", w.Code)
	}
}

func TestRefreshHandler_ExpiredToken_Returns401AndInvalidatesFamily(t *testing.T) {
	expiredToken := models.RefreshTokenResponse{
		ID: 3, UserID: 1, Valid: true,
		ExpiresAt: time.Now().Add(-time.Hour), // expired
	}
	authSvc := &mockAuthService{getRefreshTokenResult: expiredToken}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/refresh", nil,
		&http.Cookie{Name: "refresh_token", Value: "expired-token"})

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401 for expired token, got %d", w.Code)
	}
}

func TestRefreshHandler_InvalidatedToken_Returns401(t *testing.T) {
	// Valid=false simulates a token that was already rotated or invalidated.
	revokedToken := models.RefreshTokenResponse{
		ID: 4, UserID: 1, Valid: false,
		ExpiresAt: time.Now().Add(time.Hour),
	}
	authSvc := &mockAuthService{getRefreshTokenResult: revokedToken}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/refresh", nil,
		&http.Cookie{Name: "refresh_token", Value: "revoked-token"})

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401 for revoked token, got %d", w.Code)
	}
}

func TestRefreshHandler_ValidToken_Returns204WithNewCookies(t *testing.T) {
	validToken := models.RefreshTokenResponse{
		ID: 5, UserID: 2, Valid: true,
		ExpiresAt: time.Now().Add(6 * 24 * time.Hour),
	}
	role := "player"
	authSvc := &mockAuthService{
		getRefreshTokenResult:        validToken,
		createNextRefreshTokenResult: models.RefreshTokenResponse{ID: 6, UserID: 2},
		generateAccessTokenResult:    models.AuthResponse{Token: "new.jwt", User: models.UserResponse{ID: 2, Email: "bob@example.com", Role: &role}},
	}
	userSvc := &mockUserService{
		getUserByIDResult: models.UserResponse{ID: 2, Email: "bob@example.com", Role: &role},
	}
	r := setupRouter(authSvc, userSvc)

	w := postJSON(r, "/api/auth/refresh", nil,
		&http.Cookie{Name: "refresh_token", Value: "valid-opaque-token"})

	if w.Code != http.StatusNoContent {
		t.Errorf("expected 204, got %d — body: %s", w.Code, w.Body.String())
	}
	if !hasCookieNamed(w, "auth_token") {
		t.Error("expected new auth_token cookie after refresh")
	}
	if !hasCookieNamed(w, "refresh_token") {
		t.Error("expected new refresh_token cookie after refresh")
	}
}

func TestRefreshHandler_CreateNextTokenError_Returns500(t *testing.T) {
	validToken := models.RefreshTokenResponse{
		ID: 5, UserID: 2, Valid: true,
		ExpiresAt: time.Now().Add(time.Hour),
	}
	authSvc := &mockAuthService{
		getRefreshTokenResult:     validToken,
		createNextRefreshTokenErr: errors.New("db error"),
	}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/refresh", nil,
		&http.Cookie{Name: "refresh_token", Value: "valid-token"})

	if w.Code != http.StatusInternalServerError {
		t.Errorf("expected 500, got %d", w.Code)
	}
}

func TestRefreshHandler_UserLookupError_Returns500WithoutGeneratingToken(t *testing.T) {
	validToken := models.RefreshTokenResponse{
		ID: 5, UserID: 2, Valid: true,
		ExpiresAt: time.Now().Add(time.Hour),
	}
	authSvc := &mockAuthService{
		getRefreshTokenResult:        validToken,
		createNextRefreshTokenResult: models.RefreshTokenResponse{ID: 6, UserID: 2},
	}
	userSvc := &mockUserService{getUserByIDErr: errors.New("db error")}
	r := setupRouter(authSvc, userSvc)

	w := postJSON(r, "/api/auth/refresh", nil,
		&http.Cookie{Name: "refresh_token", Value: "valid-token"})

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500, got %d", w.Code)
	}
	if authSvc.generateAccessTokenCalled {
		t.Fatal("did not expect access token generation after user lookup failure")
	}
}

// ---------------------------------------------------------------------------
// Cookie security property tests
// ---------------------------------------------------------------------------

func TestAuthCookie_IsHttpOnly(t *testing.T) {
	role := "player"
	authSvc := &mockAuthService{
		registerResult:           models.AuthResponse{Token: "tok", User: models.UserResponse{ID: 1, Email: "x@x.com", Role: &role}},
		createRefreshTokenResult: models.RefreshTokenResponse{},
	}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/register", map[string]string{
		"firstName": "Xena", "lastName": "Yolanda",
		"email": "x@x.com", "phoneNumber": "+12345678901", "password": "password123",
	})

	for _, c := range w.Result().Cookies() {
		if c.Name == "auth_token" && !c.HttpOnly {
			t.Error("auth_token cookie must be HttpOnly")
		}
		if c.Name == "refresh_token" && !c.HttpOnly {
			t.Error("refresh_token cookie must be HttpOnly")
		}
	}
}

func TestAuthCookie_IsSecure(t *testing.T) {
	role := "player"
	authSvc := &mockAuthService{
		registerResult:           models.AuthResponse{Token: "tok", User: models.UserResponse{ID: 1, Email: "x@x.com", Role: &role}},
		createRefreshTokenResult: models.RefreshTokenResponse{},
	}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/register", map[string]string{
		"firstName": "Xena", "lastName": "Yolanda",
		"email": "x@x.com", "phoneNumber": "+12345678901", "password": "password123",
	})

	for _, c := range w.Result().Cookies() {
		if (c.Name == "auth_token" || c.Name == "refresh_token") && !c.Secure {
			t.Errorf("%s cookie must be Secure", c.Name)
		}
	}
}

func TestRefreshTokenCookie_ScopedToAuthPath(t *testing.T) {
	role := "player"
	authSvc := &mockAuthService{
		loginResult:              models.AuthResponse{Token: "tok", User: models.UserResponse{ID: 1, Email: "x@x.com", Role: &role}},
		createRefreshTokenResult: models.RefreshTokenResponse{},
	}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/login", map[string]string{
		"email": "x@x.com", "password": "pw",
	})

	for _, c := range w.Result().Cookies() {
		if c.Name == "refresh_token" && c.Path != "/api/auth" {
			t.Errorf("refresh_token must be scoped to /api/auth, got path %q", c.Path)
		}
	}
}

// ---------------------------------------------------------------------------
// Password reset handler tests
// ---------------------------------------------------------------------------

func TestRequestPasswordResetHandler_InvalidBody_Returns400(t *testing.T) {
	r := setupRouter(&mockAuthService{}, &mockUserService{})

	w := postJSON(r, "/api/auth/password-reset/request", map[string]string{
		"email": "notanemail",
	})

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for invalid email, got %d", w.Code)
	}
}

func TestRequestPasswordResetHandler_ValidEmail_Returns200WithoutToken(t *testing.T) {
	authSvc := &mockAuthService{requestPasswordResetResult: "reset-token-abc"}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/password-reset/request", map[string]string{
		"email": "user@example.com",
	})

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}
	body := w.Body.String()
	if contains(body, "resetToken") {
		t.Error("did not expect reset token to be exposed in response")
	}
}

func TestResetPasswordHandler_InvalidBody_Returns400(t *testing.T) {
	r := setupRouter(&mockAuthService{}, &mockUserService{})

	w := postJSON(r, "/api/auth/password-reset/confirm", map[string]string{
		"token": "tok",
		// missing password field
	})

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d", w.Code)
	}
}

func TestResetPasswordHandler_InvalidToken_Returns400(t *testing.T) {
	authSvc := &mockAuthService{resetPasswordErr: service.BadRequestError{Err: service.ErrInvalidPasswordResetToken}}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/password-reset/confirm", map[string]string{
		"token":    "some-reset-token",
		"password": "newpassword123",
	})

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for invalid reset token, got %d", w.Code)
	}
}

func TestResetPasswordHandler_WeakPassword_Returns400(t *testing.T) {
	authSvc := &mockAuthService{resetPasswordErr: service.BadRequestError{Err: errors.New("password too weak")}}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/password-reset/confirm", map[string]string{
		"token":    "some-reset-token",
		"password": "newpassword123",
	})

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for weak password, got %d", w.Code)
	}
	if !contains(w.Body.String(), "password too weak") {
		t.Errorf("expected weak password error in response, got %s", w.Body.String())
	}
}

func TestResetPasswordHandler_InternalError_Returns500(t *testing.T) {
	authSvc := &mockAuthService{resetPasswordErr: errors.New("database failure")}
	r := setupRouter(authSvc, &mockUserService{})

	w := postJSON(r, "/api/auth/password-reset/confirm", map[string]string{
		"token":    "some-reset-token",
		"password": "newpassword123",
	})

	if w.Code != http.StatusInternalServerError {
		t.Errorf("expected 500 for internal error, got %d", w.Code)
	}
}

func TestResendVerificationHandler_UserCanResendOwnVerification(t *testing.T) {
	r := setupProtectedAuthRouter(&mockAuthService{}, &mockUserService{
		getUserByIDResult: models.UserResponse{ID: 7, Email: "alice@example.com", FirstName: "Alice", EmailVerified: false},
	}, &mockEmailVerificationService{})

	w := postJSONWithHeaders(r, "/api/auth/resend-verification", map[string]any{
		"userId": 7,
		"email":  "alice@example.com",
	}, map[string]string{
		"X-Test-User-ID":   "7",
		"X-Test-User-Role": "player",
	})

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d — body: %s", w.Code, w.Body.String())
	}
}

func TestResendVerificationHandler_AdminCanResendForAnotherUser(t *testing.T) {
	r := setupProtectedAuthRouter(&mockAuthService{}, &mockUserService{
		getUserByIDResult: models.UserResponse{ID: 9, Email: "bob@example.com", FirstName: "Bob", EmailVerified: false},
	}, &mockEmailVerificationService{})

	w := postJSONWithHeaders(r, "/api/auth/resend-verification", map[string]any{
		"userId": 9,
		"email":  "bob@example.com",
	}, map[string]string{
		"X-Test-User-ID":   "1",
		"X-Test-User-Role": "admin",
	})

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d — body: %s", w.Code, w.Body.String())
	}
}

func TestResendVerificationHandler_NonAdminCannotResendForOtherUser(t *testing.T) {
	r := setupProtectedAuthRouter(&mockAuthService{}, &mockUserService{}, &mockEmailVerificationService{})

	w := postJSONWithHeaders(r, "/api/auth/resend-verification", map[string]any{
		"userId": 9,
		"email":  "bob@example.com",
	}, map[string]string{
		"X-Test-User-ID":   "7",
		"X-Test-User-Role": "player",
	})

	if w.Code != http.StatusForbidden {
		t.Errorf("expected 403, got %d — body: %s", w.Code, w.Body.String())
	}
}

func TestResendVerificationHandler_EmailMismatchReturns403(t *testing.T) {
	r := setupProtectedAuthRouter(&mockAuthService{}, &mockUserService{
		getUserByIDResult: models.UserResponse{ID: 7, Email: "alice@example.com", FirstName: "Alice", EmailVerified: false},
	}, &mockEmailVerificationService{})

	w := postJSONWithHeaders(r, "/api/auth/resend-verification", map[string]any{
		"userId": 7,
		"email":  "other@example.com",
	}, map[string]string{
		"X-Test-User-ID":   "7",
		"X-Test-User-Role": "player",
	})

	if w.Code != http.StatusForbidden {
		t.Errorf("expected 403, got %d — body: %s", w.Code, w.Body.String())
	}
}

func TestResendVerificationHandler_AlreadyVerifiedReturns409(t *testing.T) {
	r := setupProtectedAuthRouter(&mockAuthService{}, &mockUserService{
		getUserByIDResult: models.UserResponse{ID: 7, Email: "alice@example.com", FirstName: "Alice", EmailVerified: true},
	}, &mockEmailVerificationService{})

	w := postJSONWithHeaders(r, "/api/auth/resend-verification", map[string]any{
		"userId": 7,
		"email":  "alice@example.com",
	}, map[string]string{
		"X-Test-User-ID":   "7",
		"X-Test-User-Role": "player",
	})

	if w.Code != http.StatusConflict {
		t.Errorf("expected 409, got %d — body: %s", w.Code, w.Body.String())
	}
}

func TestResendVerificationHandler_CooldownReturns429(t *testing.T) {
	r := setupProtectedAuthRouter(&mockAuthService{}, &mockUserService{
		getUserByIDResult: models.UserResponse{ID: 7, Email: "alice@example.com", FirstName: "Alice", EmailVerified: false},
	}, &mockEmailVerificationService{resendErr: service.ErrVerificationResendTooSoon})

	w := postJSONWithHeaders(r, "/api/auth/resend-verification", map[string]any{
		"userId": 7,
		"email":  "alice@example.com",
	}, map[string]string{
		"X-Test-User-ID":   "7",
		"X-Test-User-Role": "player",
	})

	if w.Code != http.StatusTooManyRequests {
		t.Errorf("expected 429, got %d — body: %s", w.Code, w.Body.String())
	}
}

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

func contains(s, sub string) bool {
	if len(sub) == 0 {
		return true
	}
	if len(s) < len(sub) {
		return false
	}
	for i := 0; i <= len(s)-len(sub); i++ {
		if s[i:i+len(sub)] == sub {
			return true
		}
	}
	return false
}
