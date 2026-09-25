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
	mockTeamWithPlayersResponses []models.TeamResponse
	mockTeamDetailedResponse     models.TeamResponse
	createdTeam                  models.TeamResponse
	mockErr                      error

	lastTeamID              int64
	lastCreateReq           *models.CreateTeamRequest
	lastUpdateTeamID        int64
	lastUpdateReq           *models.UpdateTeamRequest
	lastPartialUpdateTeamID int64
	lastPartialUpdateReq    *models.PartialUpdateTeamRequest
}

func (m *MockTeamRepo) ListTeams(ctx context.Context, includes []string) ([]models.TeamResponse, error) {
	if len(includes) > 0 {
		return m.mockTeamWithPlayersResponses, m.mockErr
	}
	return m.mockTeamResponses, m.mockErr
}

func (m *MockTeamRepo) ListTeamsWithPlayers(ctx context.Context) ([]models.TeamResponse, error) {
	return m.mockTeamWithPlayersResponses, m.mockErr
}

func (m *MockTeamRepo) GetTeam(ctx context.Context, teamID int64, includes []string) (models.TeamResponse, error) {
	m.lastTeamID = teamID
	if m.mockErr != nil {
		return models.TeamResponse{}, m.mockErr
	}
	if len(includes) > 0 {
		return models.TeamResponse{
			ID:      teamID,
			Name:    "Test Team",
			Players: []models.UserResponse{},
		}, nil
	}
	return m.mockTeamDetailedResponse, nil
}

func (m *MockTeamRepo) GetTeamWithPlayers(ctx context.Context, teamID int64) (models.TeamResponse, error) {
	m.lastTeamID = teamID
	if m.mockErr != nil {
		return models.TeamResponse{}, m.mockErr
	}
	return models.TeamResponse{
		ID:      teamID,
		Name:    "Test Team",
		Players: []models.UserResponse{},
	}, nil
}

func (m *MockTeamRepo) CreateTeam(ctx context.Context, team models.CreateTeamRequest) (models.TeamResponse, error) {
	m.lastCreateReq = &team
	return m.createdTeam, m.mockErr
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

func (m *MockTeamRepo) GetTeamSchedule(ctx context.Context, teamID int64) ([]models.GameResponse, error) {
	m.lastTeamID = teamID
	if m.mockErr != nil {
		return nil, m.mockErr
	}
	return []models.GameResponse{}, nil
}

func (m *MockTeamRepo) GetTeamRoster(ctx context.Context, teamID int64) ([]models.UserResponse, error) {
	m.lastTeamID = teamID
	if m.mockErr != nil {
		return nil, m.mockErr
	}
	return []models.UserResponse{}, nil
}

// Helper functions to create mock data

func createMockTeamResponse(id int64) models.TeamResponse {
	return models.TeamResponse{
		ID:   id,
		Name: "Test Team",
	}
}

func createMockTeamDetailedResponse(id int64) models.TeamResponse {
	now := time.Now()
	return models.TeamResponse{
		ID:        id,
		Name:      "Test Team",
		CreatedAt: &now,
		UpdatedAt: &now,
	}
}

func createMockTeamWithPlayersResponse(id int64) models.TeamResponse {
	now := time.Now()
	fn := "John"
	ln := "Doe"
	return models.TeamResponse{
		ID:        id,
		Name:      "Test Team",
		CreatedAt: &now,
		UpdatedAt: &now,
		Players: []models.UserResponse{
			{
				ID:        int64(id + 100),
				FirstName: fn,
				LastName:  ln,
			},
		},
	}
}

// ListTeams Tests

func TestListTeams_Simple_Success(t *testing.T) {
	mockData := []models.TeamResponse{
		createMockTeamResponse(1),
		createMockTeamResponse(2),
	}
	mockRepo := &MockTeamRepo{mockTeamResponses: mockData}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	results, err := svc.ListTeams(ctx, []string{})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 2 {
		t.Errorf("expected 2 teams, got %d", len(results))
	}
	if results[0].ID != 1 {
		t.Errorf("expected first team ID 1, got %d", results[0].ID)
	}
	if results[1].ID != 2 {
		t.Errorf("expected second team ID 2, got %d", results[1].ID)
	}
}

func TestListTeams_WithPlayers_Success(t *testing.T) {
	mockData := []models.TeamResponse{
		createMockTeamWithPlayersResponse(1),
		createMockTeamWithPlayersResponse(2),
	}
	mockRepo := &MockTeamRepo{mockTeamWithPlayersResponses: mockData}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	results, err := svc.ListTeams(ctx, []string{"players"})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 2 {
		t.Errorf("expected 2 teams, got %d", len(results))
	}
	if len(results[0].Players) == 0 {
		t.Error("expected team to have players")
	}
}

func TestListTeams_Error(t *testing.T) {
	expectedErr := errors.New("database error")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	results, err := svc.ListTeams(ctx, []string{})

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if results != nil {
		t.Errorf("expected nil results, got %v", results)
	}
}

// GetTeam Tests

func TestGetTeam_Success(t *testing.T) {
	mockData := createMockTeamDetailedResponse(1)
	mockRepo := &MockTeamRepo{mockTeamDetailedResponse: mockData}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	result, err := svc.GetTeam(ctx, 1, []string{})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if result.ID != 1 {
		t.Errorf("expected team ID 1, got %d", result.ID)
	}
	if result.Name != "Test Team" {
		t.Errorf("expected team name 'Test Team', got %s", result.Name)
	}
	if result.CreatedAt == nil {
		t.Error("expected CreatedAt to be set")
	}
}

func TestGetTeam_WithPlayers_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	result, err := svc.GetTeam(ctx, 1, []string{"players"})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if result.ID != 1 {
		t.Errorf("expected team ID 1, got %d", result.ID)
	}
	if result.Players == nil {
		t.Error("expected Players to be initialized")
	}
}

func TestGetTeam_Error(t *testing.T) {
	expectedErr := errors.New("team not found")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	result, err := svc.GetTeam(ctx, 999, []string{})

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if result.ID != 0 {
		t.Errorf("expected empty result, got %+v", result)
	}
}

// CreateTeam Tests

func TestCreateTeam_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{createdTeam: models.TeamResponse{ID: 42, Name: "New Team"}}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	req := models.CreateTeamRequest{
		Name: "New Team",
	}

	team, err := svc.CreateTeam(ctx, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if team.ID != 42 {
		t.Errorf("expected team ID 42, got %d", team.ID)
	}
	if mockRepo.lastCreateReq == nil {
		t.Error("expected lastCreateReq to be set")
	}
	if mockRepo.lastCreateReq.Name != "New Team" {
		t.Errorf("expected team name 'New Team', got %s", mockRepo.lastCreateReq.Name)
	}
}

func TestCreateTeam_Error(t *testing.T) {
	expectedErr := errors.New("duplicate team name")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	req := models.CreateTeamRequest{
		Name: "Duplicate",
	}

	team, err := svc.CreateTeam(ctx, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if team.ID != 0 {
		t.Errorf("expected empty team on error, got %+v", team)
	}
}

// UpdateTeam Tests

func TestUpdateTeam_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	req := models.UpdateTeamRequest{
		Name: "Updated Team",
	}

	err := svc.UpdateTeam(ctx, 1, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastUpdateTeamID != 1 {
		t.Errorf("expected update team ID 1, got %d", mockRepo.lastUpdateTeamID)
	}
	if mockRepo.lastUpdateReq == nil {
		t.Error("expected lastUpdateReq to be set")
	}
	if mockRepo.lastUpdateReq.Name != "Updated Team" {
		t.Errorf("expected team name 'Updated Team', got %s", mockRepo.lastUpdateReq.Name)
	}
}

func TestUpdateTeam_Error(t *testing.T) {
	expectedErr := errors.New("team not found")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	req := models.UpdateTeamRequest{
		Name: "Updated Team",
	}

	err := svc.UpdateTeam(ctx, 999, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

// PartialUpdateTeam Tests

func TestPartialUpdateTeam_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	name := "Partial Update"
	req := models.PartialUpdateTeamRequest{
		Name: &name,
	}

	err := svc.PartialUpdateTeam(ctx, 1, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastPartialUpdateTeamID != 1 {
		t.Errorf("expected partial update team ID 1, got %d", mockRepo.lastPartialUpdateTeamID)
	}
	if mockRepo.lastPartialUpdateReq == nil {
		t.Error("expected lastPartialUpdateReq to be set")
	}
	if *mockRepo.lastPartialUpdateReq.Name != "Partial Update" {
		t.Errorf("expected team name 'Partial Update', got %s", *mockRepo.lastPartialUpdateReq.Name)
	}
}

func TestPartialUpdateTeam_Error(t *testing.T) {
	expectedErr := errors.New("team not found")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	name := "Partial Update"
	req := models.PartialUpdateTeamRequest{
		Name: &name,
	}

	err := svc.PartialUpdateTeam(ctx, 999, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

// DeleteTeam Tests

func TestDeleteTeam_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	err := svc.DeleteTeam(ctx, 1)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastTeamID != 1 {
		t.Errorf("expected delete team ID 1, got %d", mockRepo.lastTeamID)
	}
}

func TestDeleteTeam_Error(t *testing.T) {
	expectedErr := errors.New("team not found")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	err := svc.DeleteTeam(ctx, 999)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

// GetTeamSchedule Tests

func TestGetTeamSchedule_Success(t *testing.T) {
	mockRepo := &MockTeamRepo{}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	results, err := svc.GetTeamSchedule(ctx, 1)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if results == nil {
		t.Error("expected results to be non-nil")
	}
	if mockRepo.lastTeamID != 1 {
		t.Errorf("expected team ID 1, got %d", mockRepo.lastTeamID)
	}
}

func TestGetTeamSchedule_Error(t *testing.T) {
	expectedErr := errors.New("team not found")
	mockRepo := &MockTeamRepo{mockErr: expectedErr}
	svc := NewTeamService(mockRepo, &MockGameDetailRepo{})
	ctx := context.Background()

	results, err := svc.GetTeamSchedule(ctx, 999)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if results != nil {
		t.Errorf("expected nil results, got %v", results)
	}
}
