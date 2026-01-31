package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/gbart/fcabl-api/internal/models"
)

// MockTeamRepo implements TeamRepository interface for testing
type MockTeamRepo struct {
	mockTeamResponses            []models.TeamResponse
	mockTeamWithPlayersResponses []models.TeamWithPlayersResponse
	mockTeamDetailedResponse     models.TeamDetailedResponse
	createdTeamID                int64
	mockErr                      error

	lastTeamID              int64
	lastCreateReq           *models.CreateTeamRequest
	lastUpdateTeamID        int64
	lastUpdateReq           *models.UpdateTeamRequest
	lastPartialUpdateTeamID int64
	lastPartialUpdateReq    *models.PartialUpdateTeamRequest
}

func (m *MockTeamRepo) ListTeams(ctx context.Context) ([]models.TeamResponse, error) {
	return m.mockTeamResponses, m.mockErr
}

func (m *MockTeamRepo) ListTeamsWithPlayers(ctx context.Context) ([]models.TeamWithPlayersResponse, error) {
	return m.mockTeamWithPlayersResponses, m.mockErr
}

func (m *MockTeamRepo) GetTeam(ctx context.Context, teamID int64) (models.TeamDetailedResponse, error) {
	m.lastTeamID = teamID
	if m.mockErr != nil {
		return models.TeamDetailedResponse{}, m.mockErr
	}
	return m.mockTeamDetailedResponse, nil
}

func (m *MockTeamRepo) GetTeamWithPlayers(ctx context.Context, teamID int64) (models.TeamWithPlayersResponse, error) {
	m.lastTeamID = teamID
	if m.mockErr != nil {
		return models.TeamWithPlayersResponse{}, m.mockErr
	}
	// Return a mock team with players
	return models.TeamWithPlayersResponse{
		TeamDetailedResponse: models.TeamDetailedResponse{
			ID:   teamID,
			Name: "Test Team",
		},
		Players: []models.PlayerInfo{},
	}, nil
}

func (m *MockTeamRepo) CreateTeam(ctx context.Context, team models.CreateTeamRequest) (int64, error) {
	m.lastCreateReq = &team
	return m.createdTeamID, m.mockErr
}

func (m *MockTeamRepo) UpdateTeam(ctx context.Context, teamID int64, team models.UpdateTeamRequest) error {
	m.lastUpdateTeamID = teamID
	m.lastUpdateReq = &team
	return m.mockErr
}

func (m *MockTeamRepo) PartialUpdateTeam(ctx context.Context, teamID int64, team models.PartialUpdateTeamRequest) error {
	m.lastPartialUpdateTeamID = teamID
	m.lastPartialUpdateReq = &team
	return m.mockErr
}

func (m *MockTeamRepo) DeleteTeam(ctx context.Context, teamID int64) error {
	m.lastTeamID = teamID
	return m.mockErr
}

func (m *MockTeamRepo) ListTeamSchedule(ctx context.Context, teamID int64) ([]models.GameDetailedResponse, error) {
	m.lastTeamID = teamID
	if m.mockErr != nil {
		return nil, m.mockErr
	}
	return []models.GameDetailedResponse{}, nil
}

// Helper functions to create mock data

func createMockTeamResponse(id int64) models.TeamResponse {
	return models.TeamResponse{
		ID:   id,
		Name: "Test Team",
	}
}

func createMockTeamDetailedResponse(id int64) models.TeamDetailedResponse {
	now := time.Now()
	return models.TeamDetailedResponse{
		ID:        id,
		Name:      "Test Team",
		CreatedAt: &now,
		UpdatedAt: &now,
	}
}

func createMockTeamWithPlayersResponse(id int64) models.TeamWithPlayersResponse {
	now := time.Now()
	return models.TeamWithPlayersResponse{
		TeamDetailedResponse: models.TeamDetailedResponse{
			ID:        id,
			Name:      "Test Team",
			CreatedAt: &now,
			UpdatedAt: &now,
		},
		Players: []models.PlayerInfo{
			{
				ID:        int64(id + 100),
				UserID:    int64(id + 200),
				FirstName: "John",
				LastName:  "Doe",
			},
		},
	}
}

func stringPtr(s string) *string {
	return &s
}

// ListTeams Tests

func TestListTeams_Simple_Success(t *testing.T) {
	mockData := []models.TeamResponse{
		createMockTeamResponse(1),
		createMockTeamResponse(2),
	}
	mockRepo := &MockTeamRepo{mockTeamResponses: mockData}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()

	results, err := svc.ListTeams(ctx, []string{})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 2 {
		t.Errorf("expected 2 teams, got %d", len(results))
	}
	if results[0].ID != 1 {
		t.Errorf("expected team ID 1, got %d", results[0].ID)
	}
	if results[0].Name != "Test Team" {
		t.Errorf("expected team name 'Test Team', got %s", results[0].Name)
	}
}

func TestListTeams_Simple_Empty(t *testing.T) {
	mockRepo := &MockTeamRepo{mockTeamResponses: []models.TeamResponse{}}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()

	results, err := svc.ListTeams(ctx, []string{})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 0 {
		t.Errorf("expected 0 teams, got %d", len(results))
	}
}

func TestListTeams_Simple_Error(t *testing.T) {
	expectedErr := errors.New("database error")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()

	results, err := svc.ListTeams(ctx, []string{})

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if results != nil {
		t.Errorf("expected nil results on error, got %v", results)
	}
}

func TestListTeams_WithPlayers_Success(t *testing.T) {
	mockData := []models.TeamWithPlayersResponse{
		createMockTeamWithPlayersResponse(1),
		createMockTeamWithPlayersResponse(2),
	}
	mockRepo := &MockTeamRepo{mockTeamWithPlayersResponses: mockData}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()

	results, err := svc.ListTeams(ctx, []string{"players"})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 2 {
		t.Errorf("expected 2 teams, got %d", len(results))
	}
	if results[0].ID != 1 {
		t.Errorf("expected team ID 1, got %d", results[0].ID)
	}
	if len(results[0].Players) != 1 {
		t.Errorf("expected 1 player, got %d", len(results[0].Players))
	}
}

func TestListTeams_WithPlayers_Error(t *testing.T) {
	expectedErr := errors.New("database error")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()

	results, err := svc.ListTeams(ctx, []string{"players"})

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if results != nil {
		t.Errorf("expected nil results on error, got %v", results)
	}
}

// GetTeam Tests

func TestGetTeam_Simple_Success(t *testing.T) {
	mockData := createMockTeamDetailedResponse(1)
	mockRepo := &MockTeamRepo{mockTeamDetailedResponse: mockData}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()
	teamID := int64(1)

	result, err := svc.GetTeam(ctx, teamID, false)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if result.ID != teamID {
		t.Errorf("expected team ID %d, got %d", teamID, result.ID)
	}
	if mockRepo.lastTeamID != teamID {
		t.Errorf("expected teamID %d, got %d", teamID, mockRepo.lastTeamID)
	}
}

func TestGetTeam_Simple_Error(t *testing.T) {
	expectedErr := errors.New("team not found")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()
	teamID := int64(999)

	_, err := svc.GetTeam(ctx, teamID, false)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if mockRepo.lastTeamID != teamID {
		t.Errorf("expected teamID %d, got %d", teamID, mockRepo.lastTeamID)
	}
}

func TestGetTeam_WithPlayers_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()
	teamID := int64(1)

	result, err := svc.GetTeam(ctx, teamID, true)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if result.ID != teamID {
		t.Errorf("expected team ID %d, got %d", teamID, result.ID)
	}
	if mockRepo.lastTeamID != teamID {
		t.Errorf("expected teamID %d, got %d", teamID, mockRepo.lastTeamID)
	}
}

// CreateTeam Tests

func TestCreateTeam_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{createdTeamID: 42}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()

	req := models.CreateTeamRequest{
		Name: "New Team",
	}

	teamID, err := svc.CreateTeam(ctx, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if teamID != 42 {
		t.Errorf("expected team ID 42, got %d", teamID)
	}
	if mockRepo.lastCreateReq == nil {
		t.Fatal("expected CreateTeam to be called with request")
	}
	if mockRepo.lastCreateReq.Name != "New Team" {
		t.Errorf("expected team name 'New Team', got %s", mockRepo.lastCreateReq.Name)
	}
}

func TestCreateTeam_Error(t *testing.T) {
	expectedErr := errors.New("insert failed")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()

	req := models.CreateTeamRequest{
		Name: "New Team",
	}

	teamID, err := svc.CreateTeam(ctx, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if teamID != 0 {
		t.Errorf("expected team ID 0 on error, got %d", teamID)
	}
}

// UpdateTeam Tests

func TestUpdateTeam_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()
	teamID := int64(1)

	req := models.UpdateTeamRequest{
		Name: "Updated Team",
		ID:   teamID,
	}

	err := svc.UpdateTeam(ctx, teamID, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastUpdateTeamID != teamID {
		t.Errorf("expected teamID %d, got %d", teamID, mockRepo.lastUpdateTeamID)
	}
	if mockRepo.lastUpdateReq == nil {
		t.Fatal("expected UpdateTeam to be called with request")
	}
	if mockRepo.lastUpdateReq.Name != "Updated Team" {
		t.Errorf("expected team name 'Updated Team', got %s", mockRepo.lastUpdateReq.Name)
	}
}

func TestUpdateTeam_Error(t *testing.T) {
	expectedErr := errors.New("update failed")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()
	teamID := int64(1)

	req := models.UpdateTeamRequest{
		Name: "Updated Team",
		ID:   teamID,
	}

	err := svc.UpdateTeam(ctx, teamID, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

// PartialUpdateTeam Tests

func TestPartialUpdateTeam_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()
	teamID := int64(1)

	name := "Partially Updated"
	req := models.PartialUpdateTeamRequest{
		Name: &name,
	}

	err := svc.PartialUpdateTeam(ctx, teamID, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastPartialUpdateTeamID != teamID {
		t.Errorf("expected teamID %d, got %d", teamID, mockRepo.lastPartialUpdateTeamID)
	}
	if mockRepo.lastPartialUpdateReq == nil {
		t.Fatal("expected PartialUpdateTeam to be called with request")
	}
	if mockRepo.lastPartialUpdateReq.Name == nil {
		t.Error("expected Name to be set in request")
	} else if *mockRepo.lastPartialUpdateReq.Name != "Partially Updated" {
		t.Errorf("expected Name to be 'Partially Updated', got %s", *mockRepo.lastPartialUpdateReq.Name)
	}
}

func TestPartialUpdateTeam_Error(t *testing.T) {
	expectedErr := errors.New("partial update failed")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()
	teamID := int64(1)

	name := "Partially Updated"
	req := models.PartialUpdateTeamRequest{
		Name: &name,
	}

	err := svc.PartialUpdateTeam(ctx, teamID, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

// DeleteTeam Tests

func TestDeleteTeam_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()
	teamID := int64(1)

	err := svc.DeleteTeam(ctx, teamID)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastTeamID != teamID {
		t.Errorf("expected teamID %d, got %d", teamID, mockRepo.lastTeamID)
	}
}

func TestDeleteTeam_Error(t *testing.T) {
	expectedErr := errors.New("delete failed")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()
	teamID := int64(1)

	err := svc.DeleteTeam(ctx, teamID)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if mockRepo.lastTeamID != teamID {
		t.Errorf("expected teamID %d, got %d", teamID, mockRepo.lastTeamID)
	}
}

// ListTeamSchedule Tests

func TestListTeamSchedule_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()
	teamID := int64(1)

	results, err := svc.ListTeamSchedule(ctx, teamID)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if results == nil {
		t.Error("expected non-nil results")
	}
	if mockRepo.lastTeamID != teamID {
		t.Errorf("expected teamID %d, got %d", teamID, mockRepo.lastTeamID)
	}
}

func TestListTeamSchedule_Error(t *testing.T) {
	expectedErr := errors.New("database error")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo)
	ctx := context.Background()
	teamID := int64(1)

	results, err := svc.ListTeamSchedule(ctx, teamID)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if results != nil {
		t.Errorf("expected nil results on error, got %v", results)
	}
	if mockRepo.lastTeamID != teamID {
		t.Errorf("expected teamID %d, got %d", teamID, mockRepo.lastTeamID)
	}
}
