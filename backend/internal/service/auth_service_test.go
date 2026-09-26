package service

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
	"github.com/jackc/pgx/v5"
)

// ---------------------------------------------------------------------------
// Mock: RefreshTokenRepository
// ---------------------------------------------------------------------------

type MockRefreshTokenRepo struct {
	// Return values
	getRefreshTokenResult models.RefreshTokenResponse
	getRefreshTokenErr    error
	createNewTokenResult  models.RefreshTokenResponse
	createNewTokenErr     error
	createNextTokenResult models.RefreshTokenResponse
	createNextTokenErr    error
	invalidateFamilyErr   error
	invalidateByUserErr   error

	// Call capture
	createNewTokenCalled      bool
	createNextTokenCalled     bool
	invalidateFamilyCalled    bool
	invalidateByUserCalled    bool
	lastInvalidatedTokenID    int64
	lastInvalidatedUserID     int64
	lastCreateNextPrevTokenID int64
	lastCreatedTokenHash      string
	lastCreatedUserID         int64
}

func (m *MockRefreshTokenRepo) GetRefreshToken(ctx context.Context, tokenHash string) (models.RefreshTokenResponse, error) {
	return m.getRefreshTokenResult, m.getRefreshTokenErr
}

func (m *MockRefreshTokenRepo) CreateNewRefreshToken(ctx context.Context, userID int64, tokenHash string, expiresAt time.Time) (models.RefreshTokenResponse, error) {
	m.createNewTokenCalled = true
	m.lastCreatedUserID = userID
	m.lastCreatedTokenHash = tokenHash
	return m.createNewTokenResult, m.createNewTokenErr
}

func (m *MockRefreshTokenRepo) CreateNextRefreshToken(ctx context.Context, userID int64, tokenHash string, expiresAt time.Time, prevTokenID int64) (models.RefreshTokenResponse, error) {
	m.createNextTokenCalled = true
	m.lastCreatedUserID = userID
	m.lastCreatedTokenHash = tokenHash
	m.lastCreateNextPrevTokenID = prevTokenID
	return m.createNextTokenResult, m.createNextTokenErr
}

func (m *MockRefreshTokenRepo) InvalidateRefreshTokenFamily(ctx context.Context, tokenID int64) error {
	m.invalidateFamilyCalled = true
	m.lastInvalidatedTokenID = tokenID
	return m.invalidateFamilyErr
}

func (m *MockRefreshTokenRepo) InvalidateRefreshTokensByUserID(ctx context.Context, userID int64) error {
	m.invalidateByUserCalled = true
	m.lastInvalidatedUserID = userID
	return m.invalidateByUserErr
}

// ---------------------------------------------------------------------------
// Mock: JWTService
// ---------------------------------------------------------------------------

type MockJWTService struct {
	generateTokenResult string
	generateTokenErr    error
	validateTokenResult *auth.Claims
	validateTokenErr    error

	generateTokenCalled bool
	lastUserID          int64
	lastEmail           string
	lastRole            string
}

func (m *MockJWTService) GenerateToken(userID int64, email, role string) (string, error) {
	m.generateTokenCalled = true
	m.lastUserID = userID
	m.lastEmail = email
	m.lastRole = role
	return m.generateTokenResult, m.generateTokenErr
}

func (m *MockJWTService) ValidateToken(tokenString string) (*auth.Claims, error) {
	return m.validateTokenResult, m.validateTokenErr
}

// ---------------------------------------------------------------------------
// Mock: PasswordService (auth package interface)
// ---------------------------------------------------------------------------

type MockAuthPasswordService struct {
	hashResult        string
	hashErr           error
	verifyPasswordErr error
	verifyStrengthErr error
	resetToken        string
	resetTokenErr     error

	hashCalled           bool
	verifyPasswordCalled bool
	verifyStrengthCalled bool
	lastPasswordHashed   string
}

func (m *MockAuthPasswordService) HashPassword(password string) (string, error) {
	m.hashCalled = true
	m.lastPasswordHashed = password
	return m.hashResult, m.hashErr
}

func (m *MockAuthPasswordService) VerifyPassword(hashedPassword, password string) error {
	m.verifyPasswordCalled = true
	return m.verifyPasswordErr
}

func (m *MockAuthPasswordService) VerifyPasswordStrength(password string) error {
	m.verifyStrengthCalled = true
	return m.verifyStrengthErr
}

func (m *MockAuthPasswordService) GenerateResetToken() (string, error) {
	return m.resetToken, m.resetTokenErr
}

type MockPasswordResetRepo struct {
	createTokenErr         error
	getTokenResult         repository.PasswordResetTokenResult
	getTokenErr            error
	markTokenAsUsedErr     error
	invalidateByUserErr    error
	deleteExpiredErr       error
	createTokenCalled      bool
	getTokenCalled         bool
	markTokenUsedCalled    bool
	invalidateByUserCalled bool
	lastUserID             int64
	lastTokenHash          string
	lastMarkedTokenHash    string
	lastExpiryMinutes      int32
	lastInvalidatedUserID  int64
}

func (m *MockPasswordResetRepo) CreateToken(ctx context.Context, userID int64, tokenHash string, expiryMinutes int32) (int64, error) {
	m.createTokenCalled = true
	m.lastUserID = userID
	m.lastTokenHash = tokenHash
	m.lastExpiryMinutes = expiryMinutes
	return 1, m.createTokenErr
}

func (m *MockPasswordResetRepo) GetToken(ctx context.Context, tokenHash string) (repository.PasswordResetTokenResult, error) {
	m.getTokenCalled = true
	m.lastTokenHash = tokenHash
	return m.getTokenResult, m.getTokenErr
}

func (m *MockPasswordResetRepo) MarkTokenAsUsed(ctx context.Context, tokenHash string) error {
	m.markTokenUsedCalled = true
	m.lastMarkedTokenHash = tokenHash
	return m.markTokenAsUsedErr
}

func (m *MockPasswordResetRepo) InvalidateTokensByUserID(ctx context.Context, userID int64) error {
	m.invalidateByUserCalled = true
	m.lastInvalidatedUserID = userID
	return m.invalidateByUserErr
}

func (m *MockPasswordResetRepo) DeleteExpiredTokens(ctx context.Context) error {
	return m.deleteExpiredErr
}

type mockAuthEmailSender struct {
	sendErr     error
	sendCalled  bool
	lastRequest EmailRequest
}

func (m *mockAuthEmailSender) SendEmail(request EmailRequest) error {
	m.sendCalled = true
	m.lastRequest = request
	return m.sendErr
}

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

func makeRole(r string) *string { return &r }

func makeUserResponse(id int64, email, role string) models.UserResponse {
	r := role
	return models.UserResponse{ID: id, Email: email, FirstName: "Test", LastName: "User", Role: &r}
}

func makeUserWithPassword(id int64, email, role, hash string) models.UserWithPasswordResponse {
	r := role
	return models.UserWithPasswordResponse{ID: id, Email: email, FirstName: "Test", LastName: "User",
		Role: &r, PasswordHash: hash}
}

func newAuthSvc(userRepo *MockUserRepo, rtRepo *MockRefreshTokenRepo,
	pw *MockAuthPasswordService, jwt *MockJWTService) AuthService {
	return NewAuthService(userRepo, rtRepo, pw, jwt)
}

func newAuthSvcWithPasswordReset(userRepo repository.UserRepository, rtRepo repository.RefreshTokenRepository,
	prRepo repository.PasswordResetRepository, pw auth.PasswordService, jwt auth.JWTService,
	emailSvc EmailService, frontendURL string, expiryMinutes int) AuthService {
	return NewAuthServiceWithPasswordReset(userRepo, rtRepo, prRepo, pw, jwt, emailSvc, frontendURL, expiryMinutes, 0)
}

// ---------------------------------------------------------------------------
// 1. Register
// ---------------------------------------------------------------------------

func TestRegister_Success(t *testing.T) {
	user := makeUserResponse(1, "alice@example.com", "player")
	userRepo := &MockUserRepo{
		mockErr:     pgx.ErrNoRows, // email not found — ok to register
		createdUser: user,
	}
	// GetUserByEmail returns ErrNoRows → proceed; CreateUser returns user
	// We need separate errors per call. Use a counter trick via a wrapper.
	callCount := 0
	userRepo.mockErr = nil // will set per method below

	// Build a custom mock that returns ErrNoRows on GetUserByEmail, success on CreateUser.
	customRepo := &mockUserRepoWithCallControl{
		getByEmailErr: pgx.ErrNoRows,
		createdUser:   user,
		createUserErr: nil,
	}
	pw := &MockAuthPasswordService{hashResult: "$2a$12$fakehash"}
	jwt := &MockJWTService{generateTokenResult: "signed.jwt.token"}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	req := models.RegisterRequest{
		Email: "alice@example.com", Password: "password123",
		FirstName: "Alice", LastName: "Smith", PhoneNumber: "+1234567890",
	}
	resp, err := svc.Register(context.Background(), req)

	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if resp.Token != "signed.jwt.token" {
		t.Errorf("expected JWT token in response, got %q", resp.Token)
	}
	if resp.User.ID != 1 {
		t.Errorf("expected user ID 1, got %d", resp.User.ID)
	}
	if !pw.hashCalled {
		t.Error("expected HashPassword to be called")
	}
	if pw.lastPasswordHashed != "password123" {
		t.Errorf("expected plaintext password to be hashed, got %q", pw.lastPasswordHashed)
	}
	if !jwt.generateTokenCalled {
		t.Error("expected GenerateToken to be called")
	}
	// Role must be "player" (hardcoded in Register)
	if jwt.lastRole != "player" {
		t.Errorf("expected role 'player' in JWT claims, got %q", jwt.lastRole)
	}
	_ = callCount
}

func TestRegister_NormalizesEmailBeforeLookupAndCreate(t *testing.T) {
	user := makeUserResponse(1, "alice@example.com", "player")
	customRepo := &mockUserRepoWithCallControl{
		getByEmailErr: pgx.ErrNoRows,
		createdUser:   user,
	}
	pw := &MockAuthPasswordService{hashResult: "$2a$12$fakehash"}
	jwt := &MockJWTService{generateTokenResult: "signed.jwt.token"}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	_, err := svc.Register(context.Background(), models.RegisterRequest{
		Email:       "  Alice@Example.COM  ",
		Password:    "password123",
		FirstName:   "Alice",
		LastName:    "Smith",
		PhoneNumber: "+1234567890",
	})

	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if customRepo.lastGetByEmail != "alice@example.com" {
		t.Fatalf("expected registration lookup email to be normalized, got %q", customRepo.lastGetByEmail)
	}
	if customRepo.lastCreatedUser.Email != "alice@example.com" {
		t.Fatalf("expected created user email to be normalized, got %q", customRepo.lastCreatedUser.Email)
	}
}

func TestRegister_DuplicateEmail(t *testing.T) {
	existingUser := makeUserResponse(5, "taken@example.com", "player")
	customRepo := &mockUserRepoWithCallControl{
		getByEmailResult: existingUser,
		getByEmailErr:    nil, // user found → duplicate
	}
	pw := &MockAuthPasswordService{}
	jwt := &MockJWTService{}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	req := models.RegisterRequest{
		Email: "taken@example.com", Password: "password123",
		FirstName: "Bob", LastName: "Jones", PhoneNumber: "+1111111111",
	}
	_, err := svc.Register(context.Background(), req)

	if err == nil {
		t.Fatal("expected error for duplicate email, got nil")
	}
	if err.Error() != "Email already registered" {
		t.Errorf("expected 'Email already registered', got %q", err.Error())
	}
	if customRepo.createUserCalled {
		t.Error("CreateUser must not be called when email is already taken")
	}
	if pw.hashCalled {
		t.Error("HashPassword must not be called when email is already taken")
	}
}

func TestRegister_WeakPassword(t *testing.T) {
	customRepo := &mockUserRepoWithCallControl{getByEmailErr: pgx.ErrNoRows}
	pw := &MockAuthPasswordService{verifyStrengthErr: errors.New("password must be at least 8 characters")}
	jwt := &MockJWTService{}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	req := models.RegisterRequest{
		Email: "weak@example.com", Password: "short",
		FirstName: "X", LastName: "Y", PhoneNumber: "+1234567890",
	}
	_, err := svc.Register(context.Background(), req)

	if err == nil {
		t.Fatal("expected error for weak password")
	}
	if err.Error() != "password must be at least 8 characters" {
		t.Errorf("unexpected error message: %q", err.Error())
	}
	if pw.hashCalled {
		t.Error("HashPassword must not be called for a weak password")
	}
	if customRepo.createUserCalled {
		t.Error("CreateUser must not be called for a weak password")
	}
}

func TestRegister_DBCheckError(t *testing.T) {
	customRepo := &mockUserRepoWithCallControl{getByEmailErr: errors.New("connection refused")}
	pw := &MockAuthPasswordService{}
	jwt := &MockJWTService{}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	req := models.RegisterRequest{
		Email: "x@example.com", Password: "password123",
		FirstName: "X", LastName: "Y", PhoneNumber: "+1234567890",
	}
	_, err := svc.Register(context.Background(), req)

	if err == nil || err.Error() != "Registration failed. Please contact support." {
		t.Errorf("expected 'Registration failed. Please contact support.', got %v", err)
	}
	if customRepo.createUserCalled {
		t.Error("CreateUser must not be called after DB check error")
	}
}

func TestRegister_HashError(t *testing.T) {
	customRepo := &mockUserRepoWithCallControl{getByEmailErr: pgx.ErrNoRows}
	pw := &MockAuthPasswordService{hashErr: errors.New("bcrypt exploded")}
	jwt := &MockJWTService{}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	req := models.RegisterRequest{
		Email: "x@example.com", Password: "password123",
		FirstName: "X", LastName: "Y", PhoneNumber: "+1234567890",
	}
	_, err := svc.Register(context.Background(), req)

	if err == nil || err.Error() != "Registration failed. Please contact support." {
		t.Errorf("expected 'Registration failed. Please contact support.', got %v", err)
	}
	if customRepo.createUserCalled {
		t.Error("CreateUser must not be called after hash error")
	}
}

func TestRegister_CreateUserDBError(t *testing.T) {
	customRepo := &mockUserRepoWithCallControl{
		getByEmailErr: pgx.ErrNoRows,
		createUserErr: errors.New("unique constraint violation"),
	}
	pw := &MockAuthPasswordService{hashResult: "$2a$12$fakehash"}
	jwt := &MockJWTService{}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	req := models.RegisterRequest{
		Email: "x@example.com", Password: "password123",
		FirstName: "X", LastName: "Y", PhoneNumber: "+1234567890",
	}
	_, err := svc.Register(context.Background(), req)

	if err == nil || err.Error() != "Registration failed. Please contact support." {
		t.Errorf("expected 'Registration failed. Please contact support.', got %v", err)
	}
}

func TestRegister_JWTGenerationError(t *testing.T) {
	user := makeUserResponse(1, "x@example.com", "player")
	customRepo := &mockUserRepoWithCallControl{
		getByEmailErr: pgx.ErrNoRows,
		createdUser:   user,
	}
	pw := &MockAuthPasswordService{hashResult: "$2a$12$fakehash"}
	jwt := &MockJWTService{generateTokenErr: errors.New("signing key missing")}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	req := models.RegisterRequest{
		Email: "x@example.com", Password: "password123",
		FirstName: "X", LastName: "Y", PhoneNumber: "+1234567890",
	}
	_, err := svc.Register(context.Background(), req)

	if err == nil || err.Error() != "Registration failed. Please contact support." {
		t.Errorf("expected 'Registration failed. Please contact support.', got %v", err)
	}
}

func TestRegister_RoleIsplayer(t *testing.T) {
	user := makeUserResponse(1, "x@example.com", "player")
	customRepo := &mockUserRepoWithCallControl{
		getByEmailErr: pgx.ErrNoRows,
		createdUser:   user,
	}
	pw := &MockAuthPasswordService{hashResult: "$2a$12$fakehash"}
	jwt := &MockJWTService{generateTokenResult: "tok"}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	req := models.RegisterRequest{
		Email: "x@example.com", Password: "password123",
		FirstName: "X", LastName: "Y", PhoneNumber: "+1234567890",
	}
	_, _ = svc.Register(context.Background(), req)

	if jwt.lastRole != "player" {
		t.Errorf("JWT must carry role 'player' on registration, got %q", jwt.lastRole)
	}
}

// ---------------------------------------------------------------------------
// 2. Login
// ---------------------------------------------------------------------------

func TestLogin_Success(t *testing.T) {
	uwp := makeUserWithPassword(2, "bob@example.com", "player", "$2a$12$realHash")
	customRepo := &mockUserRepoWithCallControl{getUserWithPasswordResult: uwp}
	pw := &MockAuthPasswordService{verifyPasswordErr: nil}
	jwt := &MockJWTService{generateTokenResult: "login.jwt"}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	resp, err := svc.Login(context.Background(), models.LoginRequest{
		Email: "bob@example.com", Password: "correctpassword",
	})

	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if resp.Token != "login.jwt" {
		t.Errorf("expected JWT in response, got %q", resp.Token)
	}
	if resp.User.ID != 2 {
		t.Errorf("expected user ID 2, got %d", resp.User.ID)
	}
	if resp.User.Email != "bob@example.com" {
		t.Errorf("expected email bob@example.com, got %s", resp.User.Email)
	}
}

func TestLogin_NormalizesEmailBeforeLookup(t *testing.T) {
	uwp := makeUserWithPassword(2, "bob@example.com", "player", "$2a$12$realHash")
	customRepo := &mockUserRepoWithCallControl{getUserWithPasswordResult: uwp}
	pw := &MockAuthPasswordService{verifyPasswordErr: nil}
	jwt := &MockJWTService{generateTokenResult: "login.jwt"}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	_, err := svc.Login(context.Background(), models.LoginRequest{
		Email:    "  BOB@Example.COM ",
		Password: "correctpassword",
	})

	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if customRepo.lastGetUserWithPassword != "bob@example.com" {
		t.Fatalf("expected login lookup email to be normalized, got %q", customRepo.lastGetUserWithPassword)
	}
}

func TestLogin_UserNotFound_ReturnsInvalidCredentials(t *testing.T) {
	customRepo := &mockUserRepoWithCallControl{getUserWithPasswordErr: pgx.ErrNoRows}
	pw := &MockAuthPasswordService{}
	jwt := &MockJWTService{}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	_, err := svc.Login(context.Background(), models.LoginRequest{
		Email: "ghost@example.com", Password: "anything",
	})

	if err == nil || err.Error() != "invalid credentials" {
		t.Errorf("expected 'invalid credentials' for missing user, got %v", err)
	}
}

func TestLogin_WrongPassword_ReturnsInvalidCredentials(t *testing.T) {
	uwp := makeUserWithPassword(3, "carol@example.com", "player", "$2a$12$realHash")
	customRepo := &mockUserRepoWithCallControl{getUserWithPasswordResult: uwp}
	pw := &MockAuthPasswordService{verifyPasswordErr: errors.New("crypto/bcrypt: hashedPassword is not the hash of the given password")}
	jwt := &MockJWTService{}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	_, err := svc.Login(context.Background(), models.LoginRequest{
		Email: "carol@example.com", Password: "wrongpassword",
	})

	if err == nil || err.Error() != "invalid credentials" {
		t.Errorf("expected 'invalid credentials' for wrong password, got %v", err)
	}
}

// Login user-not-found and wrong-password must return the same error message
// to prevent user enumeration.
func TestLogin_UserEnumerationPrevention(t *testing.T) {
	notFoundRepo := &mockUserRepoWithCallControl{getUserWithPasswordErr: pgx.ErrNoRows}
	wrongPwRepo := &mockUserRepoWithCallControl{
		getUserWithPasswordResult: makeUserWithPassword(1, "x@example.com", "player", "hash"),
	}
	pw := &MockAuthPasswordService{verifyPasswordErr: errors.New("wrong")}
	jwt := &MockJWTService{}

	svc1 := NewAuthService(notFoundRepo, &MockRefreshTokenRepo{}, &MockAuthPasswordService{}, jwt)
	_, err1 := svc1.Login(context.Background(), models.LoginRequest{Email: "ghost@example.com", Password: "pw"})

	svc2 := NewAuthService(wrongPwRepo, &MockRefreshTokenRepo{}, pw, jwt)
	_, err2 := svc2.Login(context.Background(), models.LoginRequest{Email: "x@example.com", Password: "wrong"})

	if err1 == nil || err2 == nil {
		t.Fatal("expected errors from both cases")
	}
	if err1.Error() != err2.Error() {
		t.Errorf("user enumeration vulnerability: not-found returns %q, wrong-pw returns %q", err1.Error(), err2.Error())
	}
}

func TestLogin_DBError_ReturnsLoginFailed(t *testing.T) {
	customRepo := &mockUserRepoWithCallControl{getUserWithPasswordErr: errors.New("connection pool exhausted")}
	pw := &MockAuthPasswordService{}
	jwt := &MockJWTService{}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	_, err := svc.Login(context.Background(), models.LoginRequest{
		Email: "x@example.com", Password: "pw",
	})

	if err == nil || err.Error() != "login failed" {
		t.Errorf("expected 'login failed' for DB error, got %v", err)
	}
}

func TestLogin_JWTError(t *testing.T) {
	uwp := makeUserWithPassword(4, "dave@example.com", "player", "$2a$12$x")
	customRepo := &mockUserRepoWithCallControl{getUserWithPasswordResult: uwp}
	pw := &MockAuthPasswordService{}
	jwt := &MockJWTService{generateTokenErr: errors.New("signing error")}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	_, err := svc.Login(context.Background(), models.LoginRequest{
		Email: "dave@example.com", Password: "pw",
	})

	if err == nil || err.Error() != "login failed" {
		t.Errorf("expected 'login failed' for JWT error, got %v", err)
	}
}

func TestLogin_PasswordHashNotInResponse(t *testing.T) {
	uwp := makeUserWithPassword(5, "eve@example.com", "player", "$2a$12$supersecret")
	customRepo := &mockUserRepoWithCallControl{getUserWithPasswordResult: uwp}
	pw := &MockAuthPasswordService{}
	jwt := &MockJWTService{generateTokenResult: "tok"}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, pw, jwt)
	resp, err := svc.Login(context.Background(), models.LoginRequest{
		Email: "eve@example.com", Password: "pw",
	})

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	// UserResponse should not expose PasswordHash; the field doesn't exist on UserResponse,
	// but we verify the response type is UserResponse (not UserWithPasswordResponse).
	// If this compiles, the type is correct and no hash is present.
	var _ models.UserResponse = resp.User
}

// ---------------------------------------------------------------------------
// 3. RefreshToken operations
// ---------------------------------------------------------------------------

func TestCreateRefreshToken_StoresHash(t *testing.T) {
	rtRepo := &MockRefreshTokenRepo{
		createNewTokenResult: models.RefreshTokenResponse{ID: 10, UserID: 1},
	}
	svc := NewAuthService(&mockUserRepoWithCallControl{}, rtRepo, &MockAuthPasswordService{}, &MockJWTService{})

	plainToken := "random-opaque-token-value"
	_, err := svc.CreateRefreshToken(context.Background(), 1, plainToken, time.Now().Add(7*24*time.Hour))

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !rtRepo.createNewTokenCalled {
		t.Error("expected CreateNewRefreshToken to be called")
	}
	// The stored hash must not be the plaintext token
	storedHash := rtRepo.lastCreatedTokenHash
	if storedHash == plainToken {
		t.Error("SECURITY: refresh token stored as plaintext, expected SHA-256 hash")
	}
	// Verify it is the correct SHA-256 hash
	expectedHash := auth.ComputeDigest(plainToken)
	if storedHash != expectedHash {
		t.Errorf("expected stored hash to be SHA-256 of token, got %q", storedHash)
	}
}

func TestCreateRefreshToken_DBError(t *testing.T) {
	rtRepo := &MockRefreshTokenRepo{createNewTokenErr: errors.New("insert failed")}
	svc := NewAuthService(&mockUserRepoWithCallControl{}, rtRepo, &MockAuthPasswordService{}, &MockJWTService{})

	_, err := svc.CreateRefreshToken(context.Background(), 1, "token", time.Now().Add(time.Hour))
	if err == nil {
		t.Error("expected error from CreateRefreshToken when DB fails")
	}
}

func TestCreateNextRefreshToken_StoresHashAndLinksPrevToken(t *testing.T) {
	rtRepo := &MockRefreshTokenRepo{
		createNextTokenResult: models.RefreshTokenResponse{ID: 20, UserID: 1},
	}
	svc := NewAuthService(&mockUserRepoWithCallControl{}, rtRepo, &MockAuthPasswordService{}, &MockJWTService{})

	newToken := "brand-new-opaque-token"
	prevID := int64(15)
	_, err := svc.CreateNextRefreshToken(context.Background(), 1, newToken, time.Now().Add(7*24*time.Hour), prevID)

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !rtRepo.createNextTokenCalled {
		t.Error("expected CreateNextRefreshToken to be called")
	}
	if rtRepo.lastCreateNextPrevTokenID != prevID {
		t.Errorf("expected prevTokenID %d, got %d", prevID, rtRepo.lastCreateNextPrevTokenID)
	}
	// Hash stored, not plaintext
	if rtRepo.lastCreatedTokenHash == newToken {
		t.Error("SECURITY: new refresh token stored as plaintext")
	}
	if rtRepo.lastCreatedTokenHash != auth.ComputeDigest(newToken) {
		t.Error("new refresh token hash does not match expected SHA-256")
	}
}

func TestGetRefreshToken_LooksUpByHash(t *testing.T) {
	storedToken := models.RefreshTokenResponse{
		ID: 7, UserID: 3, Valid: true,
		ExpiresAt: time.Now().Add(time.Hour),
	}
	rtRepo := &MockRefreshTokenRepo{getRefreshTokenResult: storedToken}
	svc := NewAuthService(&mockUserRepoWithCallControl{}, rtRepo, &MockAuthPasswordService{}, &MockJWTService{})

	plainToken := "opaque-token-from-cookie"
	resp, err := svc.GetRefreshToken(context.Background(), plainToken)

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.ID != 7 {
		t.Errorf("expected token ID 7, got %d", resp.ID)
	}
}

func TestGetRefreshToken_NotFound(t *testing.T) {
	rtRepo := &MockRefreshTokenRepo{getRefreshTokenErr: pgx.ErrNoRows}
	svc := NewAuthService(&mockUserRepoWithCallControl{}, rtRepo, &MockAuthPasswordService{}, &MockJWTService{})

	_, err := svc.GetRefreshToken(context.Background(), "unknown-token")
	if err == nil {
		t.Error("expected error when token not found")
	}
}

// ---------------------------------------------------------------------------
// 4. InvalidateRefreshTokenFamily
// ---------------------------------------------------------------------------

func TestInvalidateRefreshTokenFamily_CallsRepoWithCorrectID(t *testing.T) {
	rtRepo := &MockRefreshTokenRepo{}
	svc := NewAuthService(&mockUserRepoWithCallControl{}, rtRepo, &MockAuthPasswordService{}, &MockJWTService{})

	err := svc.InvalidateRefreshTokenFamily(context.Background(), 42)

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !rtRepo.invalidateFamilyCalled {
		t.Error("expected InvalidateRefreshTokenFamily to be called on repository")
	}
	if rtRepo.lastInvalidatedTokenID != 42 {
		t.Errorf("expected token ID 42 to be invalidated, got %d", rtRepo.lastInvalidatedTokenID)
	}
}

func TestInvalidateRefreshTokenFamily_RepoError(t *testing.T) {
	rtRepo := &MockRefreshTokenRepo{invalidateFamilyErr: errors.New("DB timeout")}
	svc := NewAuthService(&mockUserRepoWithCallControl{}, rtRepo, &MockAuthPasswordService{}, &MockJWTService{})

	err := svc.InvalidateRefreshTokenFamily(context.Background(), 1)
	if err == nil {
		t.Error("expected error when repo invalidation fails")
	}
}

// ---------------------------------------------------------------------------
// 5. VerifyToken
// ---------------------------------------------------------------------------

func TestVerifyToken_ValidJWT(t *testing.T) {
	user := makeUserResponse(9, "frank@example.com", "player")
	customRepo := &mockUserRepoWithCallControl{getUserByIDResult: user}
	jwt := &MockJWTService{
		validateTokenResult: &auth.Claims{UserID: 9, Email: "frank@example.com", Role: "player"},
	}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, &MockAuthPasswordService{}, jwt)
	resp, err := svc.VerifyToken(context.Background(), "valid.jwt.token")

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.ID != 9 {
		t.Errorf("expected user ID 9, got %d", resp.ID)
	}
}

func TestVerifyToken_InvalidJWT(t *testing.T) {
	jwt := &MockJWTService{validateTokenErr: errors.New("token signature invalid")}
	svc := NewAuthService(&mockUserRepoWithCallControl{}, &MockRefreshTokenRepo{}, &MockAuthPasswordService{}, jwt)

	_, err := svc.VerifyToken(context.Background(), "bad.token")
	if err == nil || err.Error() != "invalid or expired token" {
		t.Errorf("expected 'invalid or expired token', got %v", err)
	}
}

func TestVerifyToken_UserNotFoundInDB(t *testing.T) {
	jwt := &MockJWTService{
		validateTokenResult: &auth.Claims{UserID: 99, Email: "ghost@example.com", Role: "player"},
	}
	customRepo := &mockUserRepoWithCallControl{getUserByIDErr: pgx.ErrNoRows}
	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, &MockAuthPasswordService{}, jwt)

	_, err := svc.VerifyToken(context.Background(), "valid.but.deleted.user")
	if err == nil || err.Error() != "user not found" {
		t.Errorf("expected 'user not found', got %v", err)
	}
}

// ---------------------------------------------------------------------------
// 6. GenerateAccessToken
// ---------------------------------------------------------------------------

func TestGenerateAccessToken_Success(t *testing.T) {
	user := makeUserResponse(11, "grace@example.com", "admin")
	jwt := &MockJWTService{generateTokenResult: "admin.jwt"}

	svc := NewAuthService(&mockUserRepoWithCallControl{}, &MockRefreshTokenRepo{}, &MockAuthPasswordService{}, jwt)
	resp, err := svc.GenerateAccessToken(context.Background(), user)

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.Token != "admin.jwt" {
		t.Errorf("expected 'admin.jwt', got %q", resp.Token)
	}
	if jwt.lastRole != "admin" {
		t.Errorf("expected role 'admin' in generated token, got %q", jwt.lastRole)
	}
	if jwt.lastUserID != 11 {
		t.Errorf("expected userID 11, got %d", jwt.lastUserID)
	}
}

func TestGenerateAccessToken_JWTError(t *testing.T) {
	user := makeUserResponse(11, "grace@example.com", "admin")
	jwt := &MockJWTService{generateTokenErr: errors.New("key error")}

	svc := NewAuthService(&mockUserRepoWithCallControl{}, &MockRefreshTokenRepo{}, &MockAuthPasswordService{}, jwt)
	_, err := svc.GenerateAccessToken(context.Background(), user)

	if err == nil || err.Error() != "Failed to generate access token" {
		t.Errorf("expected 'Failed to generate access token', got %v", err)
	}
}

// ---------------------------------------------------------------------------
// 7. GoogleLogin
// ---------------------------------------------------------------------------

func TestRequestPasswordReset_Success(t *testing.T) {
	user := makeUserResponse(7, "alice@example.com", "player")
	user.FirstName = "Alice"
	customRepo := &mockUserRepoWithCallControl{getByEmailResult: user}
	resetRepo := &MockPasswordResetRepo{}
	pw := &MockAuthPasswordService{resetToken: strings.Repeat("a", 128)}
	jwt := &MockJWTService{}
	emailSvc := &mockAuthEmailSender{}

	svc := newAuthSvcWithPasswordReset(customRepo, &MockRefreshTokenRepo{}, resetRepo, pw, jwt, emailSvc, "http://localhost:5173", 60)
	resetToken, err := svc.RequestPasswordReset(context.Background(), "alice@example.com")

	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if resetToken != strings.Repeat("a", 128) {
		t.Fatalf("expected reset token to be returned to caller, got %q", resetToken)
	}
	if !resetRepo.createTokenCalled {
		t.Fatal("expected reset token to be stored")
	}
	if resetRepo.lastUserID != 7 {
		t.Fatalf("expected token created for user 7, got %d", resetRepo.lastUserID)
	}
	if resetRepo.lastTokenHash == resetToken {
		t.Fatal("expected reset token to be stored hashed, not plaintext")
	}
	if resetRepo.lastTokenHash != auth.ComputeDigest(resetToken) {
		t.Fatal("expected stored reset token hash to match SHA-256 digest")
	}
	if !resetRepo.invalidateByUserCalled {
		t.Fatal("expected existing reset tokens to be invalidated before creating a new one")
	}
	if resetRepo.lastInvalidatedUserID != 7 {
		t.Fatalf("expected invalidation for user 7, got %d", resetRepo.lastInvalidatedUserID)
	}
	if resetRepo.lastExpiryMinutes != 60 {
		t.Fatalf("expected 60-minute reset expiry, got %d", resetRepo.lastExpiryMinutes)
	}
	if !emailSvc.sendCalled {
		t.Fatal("expected password reset email to be sent")
	}
	if emailSvc.lastRequest.Subject != "Reset your FCABL password" {
		t.Fatalf("unexpected email subject: %q", emailSvc.lastRequest.Subject)
	}
	if !strings.Contains(emailSvc.lastRequest.Content, "http://localhost:5173/password-reset?token="+resetToken) {
		t.Fatal("expected password reset email to include frontend reset URL with token")
	}
}

func TestRequestPasswordReset_NormalizesEmailBeforeLookup(t *testing.T) {
	user := makeUserResponse(7, "alice@example.com", "player")
	user.FirstName = "Alice"
	customRepo := &mockUserRepoWithCallControl{getByEmailResult: user}
	resetRepo := &MockPasswordResetRepo{}
	pw := &MockAuthPasswordService{resetToken: strings.Repeat("a", 128)}
	jwt := &MockJWTService{}
	emailSvc := &mockAuthEmailSender{}

	svc := newAuthSvcWithPasswordReset(customRepo, &MockRefreshTokenRepo{}, resetRepo, pw, jwt, emailSvc, "http://localhost:5173", 60)
	_, err := svc.RequestPasswordReset(context.Background(), "  Alice@Example.COM ")

	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if customRepo.lastGetByEmail != "alice@example.com" {
		t.Fatalf("expected password reset lookup email to be normalized, got %q", customRepo.lastGetByEmail)
	}
}

func TestRequestPasswordReset_UserNotFound_ReturnsSuccessWithoutSideEffects(t *testing.T) {
	customRepo := &mockUserRepoWithCallControl{getByEmailErr: pgx.ErrNoRows}
	resetRepo := &MockPasswordResetRepo{}
	pw := &MockAuthPasswordService{resetToken: strings.Repeat("a", 128)}
	emailSvc := &mockAuthEmailSender{}

	svc := newAuthSvcWithPasswordReset(customRepo, &MockRefreshTokenRepo{}, resetRepo, pw, &MockJWTService{}, emailSvc, "http://localhost:5173", 60)
	resetToken, err := svc.RequestPasswordReset(context.Background(), "ghost@example.com")

	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if resetToken != "" {
		t.Fatalf("expected no token when email is missing, got %q", resetToken)
	}
	if resetRepo.createTokenCalled {
		t.Fatal("did not expect token persistence when email is missing")
	}
	if resetRepo.invalidateByUserCalled {
		t.Fatal("did not expect invalidation when email is missing")
	}
	if emailSvc.sendCalled {
		t.Fatal("did not expect email to be sent when email is missing")
	}
}

func TestRequestPasswordReset_DBLookupFailure_ReturnsError(t *testing.T) {
	customRepo := &mockUserRepoWithCallControl{getByEmailErr: errors.New("db unavailable")}
	resetRepo := &MockPasswordResetRepo{}
	pw := &MockAuthPasswordService{resetToken: strings.Repeat("a", 128)}
	emailSvc := &mockAuthEmailSender{}

	svc := newAuthSvcWithPasswordReset(customRepo, &MockRefreshTokenRepo{}, resetRepo, pw, &MockJWTService{}, emailSvc, "http://localhost:5173", 60)
	_, err := svc.RequestPasswordReset(context.Background(), "alice@example.com")

	if err == nil || err.Error() != "failed to process request" {
		t.Fatalf("expected failed-to-process error, got %v", err)
	}
}

func TestRequestPasswordReset_InvalidateExistingTokensFailure_ReturnsError(t *testing.T) {
	user := makeUserResponse(7, "alice@example.com", "player")
	user.FirstName = "Alice"
	customRepo := &mockUserRepoWithCallControl{getByEmailResult: user}
	resetRepo := &MockPasswordResetRepo{invalidateByUserErr: errors.New("update failed")}
	pw := &MockAuthPasswordService{resetToken: strings.Repeat("a", 128)}
	emailSvc := &mockAuthEmailSender{}

	svc := newAuthSvcWithPasswordReset(customRepo, &MockRefreshTokenRepo{}, resetRepo, pw, &MockJWTService{}, emailSvc, "http://localhost:5173", 60)
	_, err := svc.RequestPasswordReset(context.Background(), "alice@example.com")

	if err == nil || err.Error() != "failed to process request" {
		t.Fatalf("expected failed-to-process error, got %v", err)
	}
	if resetRepo.createTokenCalled {
		t.Fatal("did not expect new reset token to be created when invalidation fails")
	}
	if emailSvc.sendCalled {
		t.Fatal("did not expect email to be sent when invalidation fails")
	}
}

func TestResetPassword_Success(t *testing.T) {
	customRepo := &mockUserRepoWithCallControl{}
	rtRepo := &MockRefreshTokenRepo{}
	resetRepo := &MockPasswordResetRepo{getTokenResult: repository.PasswordResetTokenResult{UserID: 11}}
	pw := &MockAuthPasswordService{hashResult: "$2a$12$newhash"}

	svc := newAuthSvcWithPasswordReset(customRepo, rtRepo, resetRepo, pw, &MockJWTService{}, &mockAuthEmailSender{}, "http://localhost:5173", 60)
	err := svc.ResetPassword(context.Background(), "plain-reset-token", "StrongPassword123!")

	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if !pw.verifyStrengthCalled {
		t.Fatal("expected password strength check")
	}
	if !pw.hashCalled {
		t.Fatal("expected password hashing")
	}
	if customRepo.lastUpdatedPasswordUserID != 11 {
		t.Fatalf("expected password update for user 11, got %d", customRepo.lastUpdatedPasswordUserID)
	}
	if customRepo.lastUpdatedPasswordHash != "$2a$12$newhash" {
		t.Fatalf("expected hashed password to be persisted, got %q", customRepo.lastUpdatedPasswordHash)
	}
	if !rtRepo.invalidateByUserCalled {
		t.Fatal("expected refresh tokens to be revoked for the user")
	}
	if rtRepo.lastInvalidatedUserID != 11 {
		t.Fatalf("expected refresh token revocation for user 11, got %d", rtRepo.lastInvalidatedUserID)
	}
	if !resetRepo.markTokenUsedCalled {
		t.Fatal("expected reset token to be marked used")
	}
	if resetRepo.lastMarkedTokenHash != auth.ComputeDigest("plain-reset-token") {
		t.Fatal("expected hashed reset token to be marked used")
	}
}

func TestResetPassword_RevokeRefreshTokensFailure_ReturnsError(t *testing.T) {
	customRepo := &mockUserRepoWithCallControl{}
	rtRepo := &MockRefreshTokenRepo{invalidateByUserErr: errors.New("invalidate failed")}
	resetRepo := &MockPasswordResetRepo{getTokenResult: repository.PasswordResetTokenResult{UserID: 11}}
	pw := &MockAuthPasswordService{hashResult: "$2a$12$newhash"}

	svc := newAuthSvcWithPasswordReset(customRepo, rtRepo, resetRepo, pw, &MockJWTService{}, &mockAuthEmailSender{}, "http://localhost:5173", 60)
	err := svc.ResetPassword(context.Background(), "plain-reset-token", "StrongPassword123!")

	if err == nil {
		t.Fatal("expected error when refresh token revocation fails")
	}
	if err.Error() != "failed to reset password" {
		t.Fatalf("expected generic reset failure, got %q", err.Error())
	}
	if !rtRepo.invalidateByUserCalled {
		t.Fatal("expected refresh token revocation attempt")
	}
	if resetRepo.markTokenUsedCalled {
		t.Fatal("did not expect reset token to be marked used when refresh token revocation fails")
	}
}

func TestResetPassword_WeakPassword_ReturnsBadRequestError(t *testing.T) {
	resetRepo := &MockPasswordResetRepo{}
	pw := &MockAuthPasswordService{verifyStrengthErr: errors.New("password too weak")}

	svc := newAuthSvcWithPasswordReset(&mockUserRepoWithCallControl{}, &MockRefreshTokenRepo{}, resetRepo, pw, &MockJWTService{}, &mockAuthEmailSender{}, "http://localhost:5173", 60)
	err := svc.ResetPassword(context.Background(), "plain-reset-token", "weak")

	var badReqErr BadRequestError
	if !errors.As(err, &badReqErr) {
		t.Fatalf("expected bad request error, got %v", err)
	}
	if err.Error() != "password too weak" {
		t.Fatalf("expected original strength error, got %q", err.Error())
	}
	if resetRepo.getTokenCalled {
		t.Fatal("did not expect token lookup when password is weak")
	}
}

func TestResetPassword_InvalidToken_ReturnsBadRequestError(t *testing.T) {
	resetRepo := &MockPasswordResetRepo{getTokenErr: pgx.ErrNoRows}
	pw := &MockAuthPasswordService{}

	svc := newAuthSvcWithPasswordReset(&mockUserRepoWithCallControl{}, &MockRefreshTokenRepo{}, resetRepo, pw, &MockJWTService{}, &mockAuthEmailSender{}, "http://localhost:5173", 60)
	err := svc.ResetPassword(context.Background(), "missing-token", "StrongPassword123!")

	var badReqErr BadRequestError
	if !errors.As(err, &badReqErr) {
		t.Fatalf("expected bad request error, got %v", err)
	}
	if !errors.Is(err, ErrInvalidPasswordResetToken) {
		t.Fatalf("expected invalid-token sentinel, got %v", err)
	}
}

// ---------------------------------------------------------------------------
// 7. GoogleLogin
// ---------------------------------------------------------------------------

func TestGoogleLogin_ExistingGoogleIDUser(t *testing.T) {
	user := makeUserResponse(20, "google@example.com", "player")
	customRepo := &mockUserRepoWithCallControl{getUserByGoogleIDResult: user}
	jwt := &MockJWTService{generateTokenResult: "google.jwt"}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, &MockAuthPasswordService{}, jwt)
	resp, err := svc.GoogleLogin(context.Background(), "google-sub-123", "google@example.com", "Google", "User", true)

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.User.ID != 20 {
		t.Errorf("expected user ID 20, got %d", resp.User.ID)
	}
}

func TestGoogleLogin_NormalizesEmailBeforeCreate(t *testing.T) {
	newUser := makeUserResponse(22, "new-oauth@example.com", "player")
	customRepo := &mockUserRepoWithCallControl{
		getUserByGoogleIDErr:  pgx.ErrNoRows,
		createOAuthUserResult: newUser,
	}
	jwt := &MockJWTService{generateTokenResult: "new-oauth.jwt"}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, &MockAuthPasswordService{}, jwt)
	_, err := svc.GoogleLogin(context.Background(), "brand-new-sub", "  New-OAuth@Example.COM ", "New", "User", true)

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if customRepo.lastCreateOAuthEmail != "new-oauth@example.com" {
		t.Fatalf("expected OAuth email to be normalized before create, got %q", customRepo.lastCreateOAuthEmail)
	}
}

func TestGoogleLogin_LinkExistingEmailAccount(t *testing.T) {
	newUser := makeUserResponse(22, "linked@example.com", "player")
	customRepo := &mockUserRepoWithCallControl{
		getUserByGoogleIDErr:  pgx.ErrNoRows, // no Google ID match
		createOAuthUserResult: newUser,
	}
	jwt := &MockJWTService{generateTokenResult: "linked.jwt"}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, &MockAuthPasswordService{}, jwt)
	resp, err := svc.GoogleLogin(context.Background(), "new-google-sub", "linked@example.com", "Linked", "User", true)

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.User.ID != 22 {
		t.Errorf("expected created OAuth user ID 22, got %d", resp.User.ID)
	}
}

func TestGoogleLogin_CreateNewOAuthUser(t *testing.T) {
	newUser := makeUserResponse(22, "new-oauth@example.com", "player")
	customRepo := &mockUserRepoWithCallControl{
		getUserByGoogleIDErr:  pgx.ErrNoRows,
		getByEmailErr:         pgx.ErrNoRows,
		createOAuthUserResult: newUser,
	}
	jwt := &MockJWTService{generateTokenResult: "new-oauth.jwt"}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, &MockAuthPasswordService{}, jwt)
	resp, err := svc.GoogleLogin(context.Background(), "brand-new-sub", "new-oauth@example.com", "New", "User", true)

	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.User.ID != 22 {
		t.Errorf("expected user ID 22 for newly created OAuth user, got %d", resp.User.ID)
	}
}

func TestGoogleLogin_DBErrorOnGoogleIDLookup(t *testing.T) {
	customRepo := &mockUserRepoWithCallControl{getUserByGoogleIDErr: errors.New("DB error")}
	jwt := &MockJWTService{}

	svc := NewAuthService(customRepo, &MockRefreshTokenRepo{}, &MockAuthPasswordService{}, jwt)
	_, err := svc.GoogleLogin(context.Background(), "sub", "x@example.com", "X", "Y", true)

	if err == nil || err.Error() != "login failed" {
		t.Errorf("expected 'login failed', got %v", err)
	}
}

// ---------------------------------------------------------------------------
// Helper: mockUserRepoWithCallControl
// (Provides finer control than MockUserRepo for auth service tests where
// different methods need independent error control.)
// ---------------------------------------------------------------------------

type mockUserRepoWithCallControl struct {
	// GetUserByEmail
	getByEmailResult models.UserResponse
	getByEmailErr    error
	lastGetByEmail   string

	// GetUserByID
	getUserByIDResult models.UserResponse
	getUserByIDErr    error

	// GetUserByEmailWithPassword
	getUserWithPasswordResult models.UserWithPasswordResponse
	getUserWithPasswordErr    error
	lastGetUserWithPassword   string

	// CreateUser
	createdUser      models.UserResponse
	createUserErr    error
	createUserCalled bool
	lastCreatedUser  models.CreateUserRequest

	// GetUserByGoogleID
	getUserByGoogleIDResult models.UserResponse
	getUserByGoogleIDErr    error

	// SetGoogleID
	setGoogleIDErr error

	// CreateOAuthUser
	createOAuthUserResult models.UserResponse
	createOAuthUserErr    error
	lastCreateOAuthEmail  string

	// UpdateUserPassword
	updateUserPasswordErr     error
	lastUpdatedPasswordUserID int64
	lastUpdatedPasswordHash   string
}

func (m *mockUserRepoWithCallControl) ListUsers(ctx context.Context) ([]models.UserResponse, error) {
	return nil, nil
}
func (m *mockUserRepoWithCallControl) ListUsersSimple(ctx context.Context) ([]models.UserResponse, error) {
	return nil, nil
}
func (m *mockUserRepoWithCallControl) GetUserByID(ctx context.Context, userID int64) (models.UserResponse, error) {
	return m.getUserByIDResult, m.getUserByIDErr
}
func (m *mockUserRepoWithCallControl) GetUserByEmail(ctx context.Context, email string) (models.UserResponse, error) {
	m.lastGetByEmail = email
	return m.getByEmailResult, m.getByEmailErr
}
func (m *mockUserRepoWithCallControl) GetUserByEmailWithPassword(ctx context.Context, email string) (models.UserWithPasswordResponse, error) {
	m.lastGetUserWithPassword = email
	return m.getUserWithPasswordResult, m.getUserWithPasswordErr
}
func (m *mockUserRepoWithCallControl) CreateUser(ctx context.Context, user models.CreateUserRequest, passwordHash string, playerFee int32) (models.UserResponse, error) {
	m.createUserCalled = true
	m.lastCreatedUser = user
	return m.createdUser, m.createUserErr
}
func (m *mockUserRepoWithCallControl) UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error {
	return nil
}
func (m *mockUserRepoWithCallControl) PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error {
	return nil
}
func (m *mockUserRepoWithCallControl) DeleteUser(ctx context.Context, userID int64) error { return nil }
func (m *mockUserRepoWithCallControl) UpdateUserPassword(ctx context.Context, userID int64, hashedPassword string) error {
	m.lastUpdatedPasswordUserID = userID
	m.lastUpdatedPasswordHash = hashedPassword
	return m.updateUserPasswordErr
}
func (m *mockUserRepoWithCallControl) GetUserByGoogleID(ctx context.Context, googleID string) (models.UserResponse, error) {
	return m.getUserByGoogleIDResult, m.getUserByGoogleIDErr
}
func (m *mockUserRepoWithCallControl) CreateOAuthUser(ctx context.Context, email, firstName, lastName, googleID string, emailVerified bool) (models.UserResponse, error) {
	m.lastCreateOAuthEmail = email
	return m.createOAuthUserResult, m.createOAuthUserErr
}
func (m *mockUserRepoWithCallControl) SetGoogleID(ctx context.Context, userID int64, googleID string) error {
	return m.setGoogleIDErr
}
