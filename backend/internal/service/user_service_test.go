package service

import (
	"context"
	"errors"
	"fmt"
	"testing"
	"time"

	"github.com/gbart/fcabl-api/internal/models"
)

// MockUserRepo implements UserRepository interface for testing
type MockUserRepo struct {
	mockUserResponses        []models.UserResponse
	mockUserDetailedResponse models.UserDetailedResponse
	mockErr                  error
	createdUser              models.UserDetailedResponse
	lastPartialUpdateReq     *models.PartialUpdateUserRequest
}

func (m *MockUserRepo) ListUsers(ctx context.Context) ([]models.UserResponse, error) {
	return m.mockUserResponses, m.mockErr
}

func (m *MockUserRepo) GetUserByID(ctx context.Context, userID int64) (models.UserDetailedResponse, error) {
	if m.mockErr != nil {
		return models.UserDetailedResponse{}, m.mockErr
	}
	return m.mockUserDetailedResponse, nil
}

func (m *MockUserRepo) GetUserByEmail(ctx context.Context, email string) (models.UserDetailedResponse, error) {
	if m.mockErr != nil {
		return models.UserDetailedResponse{}, m.mockErr
	}
	return m.mockUserDetailedResponse, nil
}

func (m *MockUserRepo) CreateUser(ctx context.Context, user models.CreateUserRequest, passwordHash string) (models.UserDetailedResponse, error) {
	return m.createdUser, m.mockErr
}

func (m *MockUserRepo) UpdateUser(ctx context.Context, userID int64, user models.UpdateUserRequest) error {
	return m.mockErr
}

func (m *MockUserRepo) PartialUpdateUser(ctx context.Context, userID int64, user models.PartialUpdateUserRequest) error {
	m.lastPartialUpdateReq = &user
	return m.mockErr
}

func (m *MockUserRepo) DeleteUser(ctx context.Context, userID int64) error {
	return m.mockErr
}

func (m *MockUserRepo) GetUserByEmailWithPassword(ctx context.Context, email string) (models.UserWithPassword, error) {
	if m.mockErr != nil {
		return models.UserWithPassword{}, m.mockErr
	}
	return models.UserWithPassword{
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
		users[i] = models.UserResponse{
			ID:        int64(i + 1),
			Email:     fmt.Sprintf("test_user_%d@gmail.com", i+1),
			FirstName: fmt.Sprintf("John%d", i+1),
			LastName:  fmt.Sprintf("Doe%d", i+1),
			Role:      &role,
		}
	}
	return users
}

func createMockUserDetailedResponse(id int64) models.UserDetailedResponse {
	role := "admin"
	phoneNumber := fmt.Sprintf("+123456789%d", id)
	now := time.Now()
	return models.UserDetailedResponse{
		ID:          id,
		Email:       fmt.Sprintf("test_user_%d@gmail.com", id),
		PhoneNumber: &phoneNumber,
		FirstName:   fmt.Sprintf("John%d", id),
		LastName:    fmt.Sprintf("Doe%d", id),
		Role:        &role,
		CreatedAt:   &now,
		UpdatedAt:   &now,
	}
}

func TestListUsers_Success(t *testing.T) {
	mockData := createMockUserResponses(3)
	mockRepo := &MockUserRepo{mockUserResponses: mockData, mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService)
	ctx := context.Background()

	results, err := svc.ListUsers(ctx, []string{})
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 3 {
		t.Errorf("expected 3 users, got %d", len(results))
	}
	if results[0].FirstName != "John1" {
		t.Errorf("expected firstName John1, got %s", results[0].FirstName)
	}
	if *results[0].Role != "admin" {
		t.Errorf("expected role admin, got %s", *results[0].Role)
	}
}

func TestListUsers_Empty(t *testing.T) {
	mockRepo := &MockUserRepo{mockUserResponses: []models.UserResponse{}, mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService)
	ctx := context.Background()

	results, err := svc.ListUsers(ctx, []string{})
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
	svc := NewUserService(mockRepo, mockPasswordService)
	ctx := context.Background()

	results, err := svc.ListUsers(ctx, []string{})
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
	svc := NewUserService(mockRepo, mockPasswordService)
	ctx := context.Background()

	result, err := svc.GetUserByID(ctx, 1)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if result.ID != 1 {
		t.Errorf("expected user ID 1, got %d", result.ID)
	}
	if result.FirstName != "John1" {
		t.Errorf("expected firstName John1, got %s", result.FirstName)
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
	mockRepo := &MockUserRepo{mockUserDetailedResponse: models.UserDetailedResponse{}, mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService)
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
	svc := NewUserService(mockRepo, mockPasswordService)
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

func TestGetUserByEmail_Error(t *testing.T) {
	expectedErr := errors.New("email not found")
	mockRepo := &MockUserRepo{mockUserDetailedResponse: models.UserDetailedResponse{}, mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService)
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
	createdUser := models.UserDetailedResponse{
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
	svc := NewUserService(mockRepo, mockPasswordService)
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
		t.Errorf("expected firstName Jane, got %s", result.FirstName)
	}
	if result.LastName != "Smith" {
		t.Errorf("expected lastName Smith, got %s", result.LastName)
	}
}

func TestCreateUser_Error(t *testing.T) {
	expectedErr := errors.New("duplicate email")
	mockRepo := &MockUserRepo{mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{mockHashResult: "hashed-password"}
	svc := NewUserService(mockRepo, mockPasswordService)
	ctx := context.Background()

	user := models.CreateUserRequest{
		Email:     "existing@gmail.com",
		FirstName: "Jane",
		LastName:  "Smith",
		Role:      "user",
		Password:  "test123",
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
	svc := NewUserService(mockRepo, mockPasswordService)
	ctx := context.Background()

	user := models.UpdateUserRequest{
		Email:       "updated@gmail.com",
		FirstName:   "Updated",
		LastName:    "Name",
		Role:        "admin",
		PhoneNumber: "+1112223333",
	}

	err := svc.UpdateUser(ctx, 1, user)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
}

func TestUpdateUser_Error(t *testing.T) {
	expectedErr := errors.New("update failed")
	mockRepo := &MockUserRepo{mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService)
	ctx := context.Background()

	user := models.UpdateUserRequest{
		Email:       "updated@gmail.com",
		FirstName:   "Updated",
		LastName:    "Name",
		Role:        "admin",
		PhoneNumber: "+1112223333",
	}

	err := svc.UpdateUser(ctx, 1, user)
	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

func TestPartialUpdateUser_Success(t *testing.T) {
	mockRepo := &MockUserRepo{mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService)
	ctx := context.Background()

	firstName := "Partially"
	lastName := "Updated"
	user := models.PartialUpdateUserRequest{
		FirstName: &firstName,
		LastName:  &lastName,
	}

	err := svc.PartialUpdateUser(ctx, 1, user)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}

	// Verify request fields passed to repo
	if mockRepo.lastPartialUpdateReq == nil {
		t.Fatal("expected PartialUpdateUser to be called with request")
	}
	if mockRepo.lastPartialUpdateReq.FirstName == nil {
		t.Error("expected FirstName to be set in request")
	} else if *mockRepo.lastPartialUpdateReq.FirstName != "Partially" {
		t.Errorf("expected FirstName to be %q, got %q", "Partially", *mockRepo.lastPartialUpdateReq.FirstName)
	}
	if mockRepo.lastPartialUpdateReq.LastName == nil {
		t.Error("expected LastName to be set in request")
	} else if *mockRepo.lastPartialUpdateReq.LastName != "Updated" {
		t.Errorf("expected LastName to be %q, got %q", "Updated", *mockRepo.lastPartialUpdateReq.LastName)
	}

	// Verify password-related functions were not called
	if mockPasswordService.verifyPasswordStrengthCalled {
		t.Error("expected VerifyPasswordStrength NOT to be called when no password provided")
	}
	if mockPasswordService.hashPasswordCalled {
		t.Error("expected HashPassword NOT to be called when no password provided")
	}
}

func TestPartialUpdateUser_Error(t *testing.T) {
	expectedErr := errors.New("partial update failed")
	mockRepo := &MockUserRepo{mockErr: expectedErr}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService)
	ctx := context.Background()

	firstName := "Partially"
	user := models.PartialUpdateUserRequest{
		FirstName: &firstName,
	}

	err := svc.PartialUpdateUser(ctx, 1, user)
	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}

	// Verify request was still passed to repo (even though repo returned error)
	if mockRepo.lastPartialUpdateReq == nil {
		t.Fatal("expected PartialUpdateUser to be called with request")
	}
	if mockRepo.lastPartialUpdateReq.FirstName == nil {
		t.Error("expected FirstName to be set in request")
	} else if *mockRepo.lastPartialUpdateReq.FirstName != "Partially" {
		t.Errorf("expected FirstName to be %q, got %q", "Partially", *mockRepo.lastPartialUpdateReq.FirstName)
	}

	// Verify password-related functions were not called
	if mockPasswordService.verifyPasswordStrengthCalled {
		t.Error("expected VerifyPasswordStrength NOT to be called when no password provided")
	}
	if mockPasswordService.hashPasswordCalled {
		t.Error("expected HashPassword NOT to be called when no password provided")
	}
}

func TestDeleteUser_Success(t *testing.T) {
	mockRepo := &MockUserRepo{mockErr: nil}
	mockPasswordService := &MockPasswordService{}
	svc := NewUserService(mockRepo, mockPasswordService)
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
	svc := NewUserService(mockRepo, mockPasswordService)
	ctx := context.Background()

	err := svc.DeleteUser(ctx, 999)
	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}
