package service

import (
	"context"
	"errors"
	"fmt"
	"testing"
	"time"

	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/models"
)

// MockUserRepo implements UserRepository interface for testing
type MockUserRepo struct {
	mockUserResponses        []models.UserResponse
	mockUserDetailedResponse models.UserResponse
	mockErr                  error
	createdUser              models.UserResponse
	lastPartialUpdateReq     *models.PartialUpdateUserRequest
	lastGetByEmail           string
	lastCreateUserReq        *models.CreateUserRequest
	lastUpdateUserReq        *models.UpdateUserRequest
}

func (m *MockUserRepo) ListUsers(ctx context.Context) ([]models.UserResponse, error) {
	return m.mockUserResponses, m.mockErr
}

func (m *MockUserRepo) ListUsersSimple(ctx context.Context) ([]models.UserResponse, error) {
	return m.mockUserResponses, m.mockErr
}

func (m *MockUserRepo) GetUserByID(ctx context.Context, userID int64) (models.UserResponse, error) {
	if m.mockErr != nil {
		return models.UserResponse{}, m.mockErr
	}
	return m.mockUserDetailedResponse, nil
}

func (m *MockUserRepo) GetUserByEmail(ctx context.Context, email string) (models.UserResponse, error) {
	m.lastGetByEmail = email
	if m.mockErr != nil {
		return models.UserResponse{}, m.mockErr
	}
	return m.mockUserDetailedResponse, nil
}

func (m *MockUserRepo) CreateUser(ctx context.Context, user models.CreateUserRequest, passwordHash string, playerFee int32) (models.UserResponse, error) {
	m.lastCreateUserReq = &user
	return m.createdUser, m.mockErr
}

func (m *MockUserRepo) UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error {
	m.lastUpdateUserReq = &user
	return m.mockErr
}

func (m *MockUserRepo) PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error {
	m.lastPartialUpdateReq = &user
	return m.mockErr
}

func (m *MockUserRepo) DeleteUser(ctx context.Context, userID int64) error {
	return m.mockErr
}

func (m *MockUserRepo) GetUserByEmailWithPassword(ctx context.Context, email string) (models.UserWithPasswordResponse, error) {
	if m.mockErr != nil {
		return models.UserWithPasswordResponse{}, m.mockErr
	}
	return models.UserWithPasswordResponse{
		ID:           m.mockUserDetailedResponse.ID,
		Email:        m.mockUserDetailedResponse.Email,
		PhoneNumber:  m.mockUserDetailedResponse.PhoneNumber,
		FirstName:    m.mockUserDetailedResponse.FirstName,
		LastName:     m.mockUserDetailedResponse.LastName,
		Role:         m.mockUserDetailedResponse.Role,
		CreatedAt:    m.mockUserDetailedResponse.CreatedAt,
		UpdatedAt:    m.mockUserDetailedResponse.UpdatedAt,
		PasswordHash: "mock-password-hash",
	}, nil
}

func (m *MockUserRepo) UpdateUserPassword(ctx context.Context, userID int64, newPassword string) error {
	return m.mockErr
}

func (m *MockUserRepo) GetUserByGoogleID(ctx context.Context, googleID string) (models.UserResponse, error) {
	if m.mockErr != nil {
		return models.UserResponse{}, m.mockErr
	}
	return m.mockUserDetailedResponse, nil
}

func (m *MockUserRepo) CreateOAuthUser(ctx context.Context, email, firstName, lastName, googleID string, emailVerified bool) (models.UserResponse, error) {
	return m.createdUser, m.mockErr
}

func (m *MockUserRepo) SetGoogleID(ctx context.Context, userID int64, googleID string) error {
	return m.mockErr
}

// MockPasswordService implements PasswordService interface for testing
type MockPasswordService struct {
	verifyPasswordStrengthCalled bool
	hashPasswordCalled           bool
	lastPasswordVerified         string
	lastPasswordHashed           string
	mockHashResult               string
	verifyPasswordStrengthErr    error
	hashPasswordErr              error
}

func (m *MockPasswordService) HashPassword(password string) (string, error) {
	m.hashPasswordCalled = true
	m.lastPasswordHashed = password
	return m.mockHashResult, m.hashPasswordErr
}

func (m *MockPasswordService) VerifyPassword(hashedPassword, password string) error {
	return nil
}

func (m *MockPasswordService) GenerateResetToken() (string, error) {
	return "mock-reset-token", nil
}

func (m *MockPasswordService) VerifyPasswordStrength(password string) error {
	m.verifyPasswordStrengthCalled = true
	m.lastPasswordVerified = password
	return m.verifyPasswordStrengthErr
}

// Helper functions to create mock data

func createMockUserResponses(numUsers int) []models.UserResponse {
	users := make([]models.UserResponse, numUsers)
	for i := range numUsers {
		role := "user"
		if i == 0 {
			role = "admin"
		}
		fn := fmt.Sprintf("John%d", i+1)
		ln := fmt.Sprintf("Doe%d", i+1)
		users[i] = models.UserResponse{
			ID:        int64(i + 1),
			Email:     fmt.Sprintf("test_user_%d@gmail.com", i+1),
			FirstName: fn,
			LastName:  ln,
			Role:      &role,
		}
	}
	return users
}

func createMockUserDetailedResponse(id int64) models.UserResponse {
	role := "admin"
	phoneNumber := fmt.Sprintf("+123456789%d", id)
	now := time.Now()
	fn := fmt.Sprintf("John%d", id)
	ln := fmt.Sprintf("Doe%d", id)
	return models.UserResponse{
		ID:          id,
		Email:       fmt.Sprintf("test_user_%d@gmail.com", id),
		PhoneNumber: &phoneNumber,
		FirstName:   fn,
		LastName:    ln,
		Role:        &role,
		CreatedAt:   &now,
		UpdatedAt:   &now,
	}
}

func testUserServiceConfig() *config.Config {
	return &config.Config{PlayerFee: 0}
}

func TestListUsers_Success(t *testing.T) {
	mockData := createMockUserResponses(3)
	mockRepo := &MockUserRepo{mockUserResponses: mockData, mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	results, err := svc.ListUsers(ctx)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 3 {
		t.Errorf("expected 3 users, got %d", len(results))
	}
	if results[0].FirstName != "John1" {
		t.Errorf("expected firstName John1, got %v", results[0].FirstName)
	}
	if *results[0].Role != "admin" {
		t.Errorf("expected role admin, got %s", *results[0].Role)
	}
}

func TestListUsers_Empty(t *testing.T) {
	mockRepo := &MockUserRepo{mockUserResponses: []models.UserResponse{}, mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	results, err := svc.ListUsers(ctx)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 0 {
		t.Errorf("expected 0 users, got %d", len(results))
	}
}

func TestListUsers_Error(t *testing.T) {
	expectedErr := errors.New("database connection failed")
	mockRepo := &MockUserRepo{mockUserResponses: nil, mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	results, err := svc.ListUsers(ctx)
	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if results != nil {
		t.Errorf("expected nil results on error, got %v", results)
	}
}

func TestGetUserByID_Success(t *testing.T) {
	mockData := createMockUserDetailedResponse(1)
	mockRepo := &MockUserRepo{mockUserDetailedResponse: mockData, mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	result, err := svc.GetUserByID(ctx, 1)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if result.ID != 1 {
		t.Errorf("expected user ID 1, got %d", result.ID)
	}
	if result.FirstName != "John1" {
		t.Errorf("expected firstName John1, got %v", result.FirstName)
	}
	if *result.Role != "admin" {
		t.Errorf("expected role admin, got %s", *result.Role)
	}
	if result.CreatedAt == nil {
		t.Error("expected CreatedAt to be set")
	}
	if result.UpdatedAt == nil {
		t.Error("expected UpdatedAt to be set")
	}
}

func TestGetUserByID_Error(t *testing.T) {
	expectedErr := errors.New("user not found")
	mockRepo := &MockUserRepo{mockUserDetailedResponse: models.UserResponse{}, mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	result, err := svc.GetUserByID(ctx, 999)
	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if result.ID != 0 {
		t.Errorf("expected empty result on error, got %+v", result)
	}
}

func TestGetUserByEmail_Success(t *testing.T) {
	mockData := createMockUserDetailedResponse(1)
	mockRepo := &MockUserRepo{mockUserDetailedResponse: mockData, mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	result, err := svc.GetUserByEmail(ctx, "test_user_1@gmail.com")
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if result.Email != "test_user_1@gmail.com" {
		t.Errorf("expected email test_user_1@gmail.com, got %s", result.Email)
	}
	if *result.PhoneNumber != "+1234567891" {
		t.Errorf("expected phone number +1234567891, got %s", *result.PhoneNumber)
	}
}

func TestGetUserByEmail_NormalizesLookup(t *testing.T) {
	mockData := createMockUserDetailedResponse(1)
	mockRepo := &MockUserRepo{mockUserDetailedResponse: mockData, mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	_, err := svc.GetUserByEmail(ctx, "  Test_User_1@GMAIL.COM ")
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if mockRepo.lastGetByEmail != "test_user_1@gmail.com" {
		t.Fatalf("expected normalized email lookup, got %q", mockRepo.lastGetByEmail)
	}
}

func TestGetUserByEmail_Error(t *testing.T) {
	expectedErr := errors.New("email not found")
	mockRepo := &MockUserRepo{mockUserDetailedResponse: models.UserResponse{}, mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	result, err := svc.GetUserByEmail(ctx, "nonexistent@gmail.com")
	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if result.ID != 0 {
		t.Errorf("expected empty result on error, got %+v", result)
	}
}

func TestCreateUser_Success(t *testing.T) {
	role := "user"
	phoneNumber := "+9876543210"
	now := time.Now()
	createdUser := models.UserResponse{
		ID:          42,
		Email:       "newuser@gmail.com",
		FirstName:   "Jane",
		LastName:    "Smith",
		Role:        &role,
		PhoneNumber: &phoneNumber,
		CreatedAt:   &now,
		UpdatedAt:   &now,
	}
	mockRepo := &MockUserRepo{createdUser: createdUser, mockErr: nil}
	mockPasswordService := &MockPasswordService{mockHashResult: "hashed-password"}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	user := models.CreateUserRequest{
		Email:       "newuser@gmail.com",
		FirstName:   "Jane",
		LastName:    "Smith",
		Role:        "user",
		PhoneNumber: "+9876543210",
		Password:    "test123",
	}

	result, err := svc.CreateUser(ctx, user)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if result.ID != 42 {
		t.Errorf("expected user ID 42, got %d", result.ID)
	}
	if result.Email != "newuser@gmail.com" {
		t.Errorf("expected email newuser@gmail.com, got %s", result.Email)
	}
	if result.FirstName != "Jane" {
		t.Errorf("expected firstName Jane, got %v", result.FirstName)
	}
	if result.LastName != "Smith" {
		t.Errorf("expected lastName Smith, got %v", result.LastName)
	}
}

func TestCreateUser_NormalizesEmail(t *testing.T) {
	role := "user"
	mockRepo := &MockUserRepo{createdUser: models.UserResponse{ID: 42, Email: "newuser@gmail.com", Role: &role}, mockErr: nil}
	mockPasswordService := &MockPasswordService{mockHashResult: "hashed-password"}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	_, err := svc.CreateUser(ctx, models.CreateUserRequest{
		Email:       "  NewUser@GMAIL.COM ",
		FirstName:   "Jane",
		LastName:    "Smith",
		Role:        "user",
		PhoneNumber: "+9876543210",
		Password:    "test123",
	})
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if mockRepo.lastCreateUserReq == nil || mockRepo.lastCreateUserReq.Email != "newuser@gmail.com" {
		t.Fatalf("expected normalized create email, got %+v", mockRepo.lastCreateUserReq)
	}
}

func TestCreateUser_Error(t *testing.T) {
	expectedErr := errors.New("duplicate email")
	mockRepo := &MockUserRepo{mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{mockHashResult: "hashed-password"}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	user := models.CreateUserRequest{
		Email:       "duplicate@gmail.com",
		FirstName:   "John",
		LastName:    "Doe",
		Role:        "user",
		PhoneNumber: "+1234567890",
		Password:    "test123",
	}

	result, err := svc.CreateUser(ctx, user)
	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if result.ID != 0 {
		t.Errorf("expected empty result on error, got %+v", result)
	}
}

func TestUpdateUser_Success(t *testing.T) {
	mockRepo := &MockUserRepo{mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	user := models.UpdateUserRequest{
		Email:       "updated@gmail.com",
		FirstName:   "UpdatedFirst",
		LastName:    "UpdatedLast",
		Role:        "admin",
		PhoneNumber: "+9999999999",
	}

	err := svc.UpdateUser(ctx, 1, user)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
}

func TestUpdateUser_NormalizesEmail(t *testing.T) {
	mockRepo := &MockUserRepo{mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	err := svc.UpdateUser(ctx, 1, models.UpdateUserRequest{
		Email:       "  Updated@GMAIL.COM ",
		FirstName:   "UpdatedFirst",
		LastName:    "UpdatedLast",
		Role:        "admin",
		PhoneNumber: "+9999999999",
	})
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if mockRepo.lastUpdateUserReq == nil || mockRepo.lastUpdateUserReq.Email != "updated@gmail.com" {
		t.Fatalf("expected normalized update email, got %+v", mockRepo.lastUpdateUserReq)
	}
}

func TestUpdateUser_Error(t *testing.T) {
	expectedErr := errors.New("user not found")
	mockRepo := &MockUserRepo{mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	user := models.UpdateUserRequest{
		Email:       "updated@gmail.com",
		FirstName:   "UpdatedFirst",
		LastName:    "UpdatedLast",
		Role:        "admin",
		PhoneNumber: "+9999999999",
	}

	err := svc.UpdateUser(ctx, 999, user)
	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

func TestPartialUpdateUser_Success(t *testing.T) {
	phoneNumber := "+15551234567"
	mockRepo := &MockUserRepo{mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	user := models.PartialUpdateUserRequest{
		PhoneNumber: &phoneNumber,
	}

	err := svc.PartialUpdateUser(ctx, 1, user)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastPartialUpdateReq == nil {
		t.Error("expected lastPartialUpdateReq to be set")
	}
	if mockRepo.lastPartialUpdateReq.PhoneNumber == nil || *mockRepo.lastPartialUpdateReq.PhoneNumber != phoneNumber {
		t.Errorf("expected phone number %s, got %v", phoneNumber, mockRepo.lastPartialUpdateReq.PhoneNumber)
	}
}

func TestPartialUpdateUser_Error(t *testing.T) {
	expectedErr := errors.New("user not found")
	firstName := "PartialFirst"
	mockRepo := &MockUserRepo{mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	user := models.PartialUpdateUserRequest{
		FirstName: &firstName,
	}

	err := svc.PartialUpdateUser(ctx, 999, user)
	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

func TestDeleteUser_Success(t *testing.T) {
	mockRepo := &MockUserRepo{mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	err := svc.DeleteUser(ctx, 1)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
}

func TestDeleteUser_Error(t *testing.T) {
	expectedErr := errors.New("user not found")
	mockRepo := &MockUserRepo{mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService, testUserServiceConfig())
	ctx := context.Background()

	err := svc.DeleteUser(ctx, 999)
	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}
