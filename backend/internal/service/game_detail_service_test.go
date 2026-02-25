package service

import (
	"context"
	"errors"
	"testing"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/repository"
)

// MockGameDetailRepo implements GameDetailRepository interface for testing
type MockGameDetailRepo struct {
	mockGameDetailResources []models.GameDetailResponse
	createdGameDetailID     int64
	mockErr                 error

	lastGameID         int64
	lastPlayerID       int64
	lastGameDetailID   int64
	lastCreateParams   *repository.CreateGameDetailsParams
	lastUpdateGameID   int64
	lastUpdatePlayerID int64
	lastUpdateScore    int32
}

func (m *MockGameDetailRepo) ListGameDetails(ctx context.Context, includes []string) ([]models.GameDetailResponse, error) {
	return m.mockGameDetailResources, m.mockErr
}

func (m *MockGameDetailRepo) ListGameDetailsByGameID(ctx context.Context, gameID int64, includes []string) ([]models.GameDetailResponse, error) {
	m.lastGameID = gameID
	return m.mockGameDetailResources, m.mockErr
}

func (m *MockGameDetailRepo) ListGameDetailsByPlayerID(ctx context.Context, playerID int64, includes []string) ([]models.GameDetailResponse, error) {
	m.lastPlayerID = playerID
	return m.mockGameDetailResources, m.mockErr
}

func (m *MockGameDetailRepo) ListGameDetailsByTeamID(ctx context.Context, teamID int64) ([]models.GameDetailResponse, error) {
	return m.mockGameDetailResources, m.mockErr
}

func (m *MockGameDetailRepo) CreateGameDetail(ctx context.Context, arg repository.CreateGameDetailsParams) (int64, error) {
	m.lastCreateParams = &arg
	return m.createdGameDetailID, m.mockErr
}

func (m *MockGameDetailRepo) UpdateGameDetailsScore(ctx context.Context, gameID int64, playerID int64, score int32) error {
	m.lastUpdateGameID = gameID
	m.lastUpdatePlayerID = playerID
	m.lastUpdateScore = score
	return m.mockErr
}

func (m *MockGameDetailRepo) DeleteGameDetail(ctx context.Context, id int64) error {
	m.lastGameDetailID = id
	return m.mockErr
}

func (m *MockGameDetailRepo) DeleteGameDetailsByGame(ctx context.Context, gameID int64) error {
	m.lastGameID = gameID
	return m.mockErr
}

func (m *MockGameDetailRepo) DeleteGameDetailsByPlayer(ctx context.Context, playerID int64) error {
	m.lastPlayerID = playerID
	return m.mockErr
}

func (m *MockGameDetailRepo) DeleteGameDetailsByGameAndPlayer(ctx context.Context, gameID int64, playerID int64) error {
	m.lastGameID = gameID
	m.lastPlayerID = playerID
	return m.mockErr
}

// Helper functions to create mock data

func createMockGameDetailResource(id int64) models.GameDetailResponse {
	return models.GameDetailResponse{
		ID:       id,
		GameID:   1,
		PlayerID: int64(id + 100),
		Score:    int32(id * 10),
	}
}

func createMockGameDetailResourceVerbose(id int64) models.GameDetailResponse {
	firstName := "Player"
	lastName := "Name"
	teamID := int64(1)
	jerseyNumber := int32(int64(id))
	return models.GameDetailResponse{
		ID:           id,
		GameID:       1,
		PlayerID:     int64(id + 100),
		TeamID:       &teamID,
		FirstName:    &firstName,
		LastName:     &lastName,
		JerseyNumber: &jerseyNumber,
		Score:        int32(id * 10),
	}
}

// ListGameDetails Tests

func TestListGameDetails_Verbose_Success(t *testing.T) {
	mockData := []models.GameDetailResponse{
		createMockGameDetailResourceVerbose(1),
		createMockGameDetailResourceVerbose(2),
	}
	mockRepo := &MockGameDetailRepo{mockGameDetailResources: mockData}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()

	results, err := svc.ListGameDetails(ctx, []string{"verbose"})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 2 {
		t.Errorf("expected 2 game details, got %d", len(results))
	}
	if results[0].ID != 1 {
		t.Errorf("expected game detail ID 1, got %d", results[0].ID)
	}
	if *results[0].FirstName != "Player" {
		t.Errorf("expected firstName 'Player', got %s", *results[0].FirstName)
	}
}

func TestListGameDetails_Verbose_Error(t *testing.T) {
	expectedErr := errors.New("database error")
	mockRepo := &MockGameDetailRepo{mockErr: expectedErr}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()

	results, err := svc.ListGameDetails(ctx, []string{"verbose"})

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if results != nil {
		t.Errorf("expected nil results on error, got %v", results)
	}
}

func TestListGameDetails_NonVerbose_Success(t *testing.T) {
	mockData := []models.GameDetailResponse{
		createMockGameDetailResource(1),
		createMockGameDetailResource(2),
	}
	mockRepo := &MockGameDetailRepo{mockGameDetailResources: mockData}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()

	results, err := svc.ListGameDetails(ctx, []string{})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 2 {
		t.Errorf("expected 2 game details, got %d", len(results))
	}
	if results[0].ID != 1 {
		t.Errorf("expected game detail ID 1, got %d", results[0].ID)
	}
	if results[0].GameID != 1 {
		t.Errorf("expected game ID 1, got %d", results[0].GameID)
	}
}

func TestListGameDetails_NonVerbose_Error(t *testing.T) {
	expectedErr := errors.New("database error")
	mockRepo := &MockGameDetailRepo{mockErr: expectedErr}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()

	results, err := svc.ListGameDetails(ctx, []string{})

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if results != nil {
		t.Errorf("expected nil results on error, got %v", results)
	}
}

func TestListGameDetails_Empty(t *testing.T) {
	mockRepo := &MockGameDetailRepo{mockGameDetailResources: []models.GameDetailResponse{}}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()

	results, err := svc.ListGameDetails(ctx, []string{})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 0 {
		t.Errorf("expected 0 game details, got %d", len(results))
	}
}

// ListGameDetailsByGameID Tests

func TestListGameDetailsByGameID_Verbose_Success(t *testing.T) {
	mockData := []models.GameDetailResponse{
		createMockGameDetailResourceVerbose(1),
		createMockGameDetailResourceVerbose(2),
	}
	mockRepo := &MockGameDetailRepo{mockGameDetailResources: mockData}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	gameID := int64(5)

	results, err := svc.ListGameDetailsByGameID(ctx, gameID, []string{"verbose"})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 2 {
		t.Errorf("expected 2 game details, got %d", len(results))
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
}

func TestListGameDetailsByGameID_Verbose_Error(t *testing.T) {
	expectedErr := errors.New("database error")
	mockRepo := &MockGameDetailRepo{mockErr: expectedErr}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	gameID := int64(5)

	results, err := svc.ListGameDetailsByGameID(ctx, gameID, []string{"verbose"})

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if results != nil {
		t.Errorf("expected nil results on error, got %v", results)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
}

func TestListGameDetailsByGameID_NonVerbose_Success(t *testing.T) {
	mockData := []models.GameDetailResponse{
		createMockGameDetailResource(1),
		createMockGameDetailResource(2),
	}
	mockRepo := &MockGameDetailRepo{mockGameDetailResources: mockData}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	gameID := int64(5)

	results, err := svc.ListGameDetailsByGameID(ctx, gameID, []string{})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 2 {
		t.Errorf("expected 2 game details, got %d", len(results))
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
}

func TestListGameDetailsByGameID_NonVerbose_Error(t *testing.T) {
	expectedErr := errors.New("database error")
	mockRepo := &MockGameDetailRepo{mockErr: expectedErr}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	gameID := int64(5)

	results, err := svc.ListGameDetailsByGameID(ctx, gameID, []string{})

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if results != nil {
		t.Errorf("expected nil results on error, got %v", results)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
}

// CreateGameDetail Tests

func TestCreateGameDetail_Success(t *testing.T) {
	mockRepo := &MockGameDetailRepo{createdGameDetailID: 42}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()

	req := models.CreateGameDetailRequest{
		GameID:   1,
		PlayerID: 101,
		Score:    int32Ptr(10),
	}

	id, err := svc.CreateGameDetail(ctx, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if id != 42 {
		t.Errorf("expected game detail ID 42, got %d", id)
	}
	if mockRepo.lastCreateParams == nil {
		t.Fatal("expected CreateGameDetail to be called with params")
	}
	if mockRepo.lastCreateParams.GameID != 1 {
		t.Errorf("expected GameID 1, got %d", mockRepo.lastCreateParams.GameID)
	}
	if mockRepo.lastCreateParams.PlayerID != 101 {
		t.Errorf("expected PlayerID 101, got %d", mockRepo.lastCreateParams.PlayerID)
	}
	if mockRepo.lastCreateParams.Score != 10 {
		t.Errorf("expected Score 10, got %d", mockRepo.lastCreateParams.Score)
	}
}

func TestCreateGameDetail_Error(t *testing.T) {
	expectedErr := errors.New("insert failed")
	mockRepo := &MockGameDetailRepo{mockErr: expectedErr}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()

	req := models.CreateGameDetailRequest{
		GameID:   1,
		PlayerID: 101,
		Score:    int32Ptr(10),
	}

	id, err := svc.CreateGameDetail(ctx, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if id != 0 {
		t.Errorf("expected game detail ID 0 on error, got %d", id)
	}
}

// UpdateGameDetailsScore Tests

func TestUpdateGameDetailsScore_Success(t *testing.T) {
	mockRepo := &MockGameDetailRepo{}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()

	req := models.UpdateGameDetailScoreRequest{
		GameID:   1,
		PlayerID: 101,
		Score:    int32Ptr(25),
	}

	err := svc.UpdateGameDetailsScore(ctx, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastUpdateGameID != 1 {
		t.Errorf("expected gameID 1, got %d", mockRepo.lastUpdateGameID)
	}
	if mockRepo.lastUpdatePlayerID != 101 {
		t.Errorf("expected playerID 101, got %d", mockRepo.lastUpdatePlayerID)
	}
	if mockRepo.lastUpdateScore != 25 {
		t.Errorf("expected score 25, got %d", mockRepo.lastUpdateScore)
	}
}

func TestUpdateGameDetailsScore_Error(t *testing.T) {
	expectedErr := errors.New("update failed")
	mockRepo := &MockGameDetailRepo{mockErr: expectedErr}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()

	req := models.UpdateGameDetailScoreRequest{
		GameID:   1,
		PlayerID: 101,
		Score:    int32Ptr(25),
	}

	err := svc.UpdateGameDetailsScore(ctx, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

// DeleteGameDetail Tests

func TestDeleteGameDetail_Success(t *testing.T) {
	mockRepo := &MockGameDetailRepo{}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	detailID := int64(1)

	err := svc.DeleteGameDetail(ctx, detailID)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastGameDetailID != detailID {
		t.Errorf("expected gameDetailID %d, got %d", detailID, mockRepo.lastGameDetailID)
	}
}

func TestDeleteGameDetail_Error(t *testing.T) {
	expectedErr := errors.New("delete failed")
	mockRepo := &MockGameDetailRepo{mockErr: expectedErr}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	detailID := int64(1)

	err := svc.DeleteGameDetail(ctx, detailID)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if mockRepo.lastGameDetailID != detailID {
		t.Errorf("expected gameDetailID %d, got %d", detailID, mockRepo.lastGameDetailID)
	}
}

// DeleteGameDetailsByGame Tests

func TestDeleteGameDetailsByGame_Success(t *testing.T) {
	mockRepo := &MockGameDetailRepo{}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	gameID := int64(5)

	err := svc.DeleteGameDetailsByGame(ctx, gameID)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
}

func TestDeleteGameDetailsByGame_Error(t *testing.T) {
	expectedErr := errors.New("delete failed")
	mockRepo := &MockGameDetailRepo{mockErr: expectedErr}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	gameID := int64(5)

	err := svc.DeleteGameDetailsByGame(ctx, gameID)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
}

// DeleteGameDetailsByPlayer Tests

func TestDeleteGameDetailsByPlayer_Success(t *testing.T) {
	mockRepo := &MockGameDetailRepo{}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	playerID := int64(101)

	err := svc.DeleteGameDetailsByPlayer(ctx, playerID)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastPlayerID != playerID {
		t.Errorf("expected playerID %d, got %d", playerID, mockRepo.lastPlayerID)
	}
}

func TestDeleteGameDetailsByPlayer_Error(t *testing.T) {
	expectedErr := errors.New("delete failed")
	mockRepo := &MockGameDetailRepo{mockErr: expectedErr}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	playerID := int64(101)

	err := svc.DeleteGameDetailsByPlayer(ctx, playerID)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if mockRepo.lastPlayerID != playerID {
		t.Errorf("expected playerID %d, got %d", playerID, mockRepo.lastPlayerID)
	}
}

// DeleteGameDetailsByGameAndPlayer Tests

func TestDeleteGameDetailsByGameAndPlayer_Success(t *testing.T) {
	mockRepo := &MockGameDetailRepo{}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	gameID := int64(5)
	playerID := int64(101)

	err := svc.DeleteGameDetailsByGameAndPlayer(ctx, gameID, playerID)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
	if mockRepo.lastPlayerID != playerID {
		t.Errorf("expected playerID %d, got %d", playerID, mockRepo.lastPlayerID)
	}
}

func TestDeleteGameDetailsByGameAndPlayer_Error(t *testing.T) {
	expectedErr := errors.New("delete failed")
	mockRepo := &MockGameDetailRepo{mockErr: expectedErr}
	svc := NewGameDetailService(mockRepo)
	ctx := context.Background()
	gameID := int64(5)
	playerID := int64(101)

	err := svc.DeleteGameDetailsByGameAndPlayer(ctx, gameID, playerID)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
	if mockRepo.lastPlayerID != playerID {
		t.Errorf("expected playerID %d, got %d", playerID, mockRepo.lastPlayerID)
	}
}
