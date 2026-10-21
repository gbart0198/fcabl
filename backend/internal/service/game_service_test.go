package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/jackc/pgx/v5/pgtype"
)

type MockGameRepo struct {
	mockGamesResponse []models.GameResponse
	mockGameResponse  models.GameResponse
	createdGameID     int64
	mockErr           error

	lastIncludes []string

	lastTeamID                int64
	lastGameID                int64
	lastCreateWithScoreReq    *models.CreateGameWithScoreRequest
	lastCreateWithoutScoreReq *models.CreateGameWithoutScoreRequest
	lastUpdateReq             *models.UpdateGameRequest
	lastPartialUpdateReq      *models.PartialUpdateGameRequest
}

func (m *MockGameRepo) ListGames(ctx context.Context, includes []string) ([]models.GameResponse, error) {
	m.lastIncludes = includes
	return m.mockGamesResponse, m.mockErr
}

func (m *MockGameRepo) ListGamesByTeamID(ctx context.Context, teamID int64, includes []string) ([]models.GameResponse, error) {
	m.lastTeamID = teamID
	return m.mockGamesResponse, m.mockErr
}

func (m *MockGameRepo) GetGame(ctx context.Context, gameID int64, includes []string) (models.GameResponse, error) {
	m.lastGameID = gameID
	m.lastIncludes = includes
	return m.mockGameResponse, m.mockErr
}

func (m *MockGameRepo) CreateGameWithScore(ctx context.Context, game models.CreateGameWithScoreRequest) (int64, error) {
	m.lastCreateWithScoreReq = &game
	return m.createdGameID, m.mockErr
}

func (m *MockGameRepo) CreateGameWithoutScore(ctx context.Context, game models.CreateGameWithoutScoreRequest) (int64, error) {
	m.lastCreateWithoutScoreReq = &game
	return m.createdGameID, m.mockErr
}

func (m *MockGameRepo) UpdateGame(ctx context.Context, gameID int64, game models.UpdateGameRequest) error {
	m.lastGameID = gameID
	m.lastUpdateReq = &game
	return m.mockErr
}

func (m *MockGameRepo) PartialUpdateGame(ctx context.Context, gameID int64, game models.PartialUpdateGameRequest) error {
	m.lastGameID = gameID
	m.lastPartialUpdateReq = &game
	return m.mockErr
}

func (m *MockGameRepo) DeleteGame(ctx context.Context, gameID int64) error {
	m.lastGameID = gameID
	return m.mockErr
}

func (m *MockGameRepo) BackupGames(ctx context.Context) error {
	return m.mockErr
}

func (m *MockGameRepo) DeleteAllGames(ctx context.Context) error {
	return m.mockErr
}

func createMockGameResponse(id int64) models.GameResponse {
	homeName := "Team A"
	awayName := "Team B"
	return models.GameResponse{
		ID:           id,
		HomeTeamID:   1,
		AwayTeamID:   2,
		HomeScore:    10,
		AwayScore:    5,
		GameTime:     time.Now(),
		Status:       "completed",
		HomeTeamName: &homeName,
		AwayTeamName: &awayName,
	}
}

func TestListGames_Success(t *testing.T) {
	mockData := []models.GameResponse{
		createMockGameResponse(1),
		createMockGameResponse(2),
	}
	mockRepo := &MockGameRepo{mockGamesResponse: mockData}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	includes := []string{"teams"}

	results, err := svc.ListGames(ctx, includes)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 2 {
		t.Errorf("expected 2 games, got %d", len(results))
	}
	if mockRepo.lastIncludes == nil || len(mockRepo.lastIncludes) != 1 || mockRepo.lastIncludes[0] != "teams" {
		t.Errorf("expected includes to contain 'teams', got %v", mockRepo.lastIncludes)
	}
}

func TestListGames_Error(t *testing.T) {
	expectedErr := errors.New("database error")
	mockRepo := &MockGameRepo{mockErr: expectedErr}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	includes := []string{"teams"}

	_, err := svc.ListGames(ctx, includes)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

func TestListGames_IncludesForwarded(t *testing.T) {
	mockRepo := &MockGameRepo{}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	includes := []string{"teams", "details"}

	_, err := svc.ListGames(ctx, includes)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(mockRepo.lastIncludes) != 2 || mockRepo.lastIncludes[0] != "teams" || mockRepo.lastIncludes[1] != "details" {
		t.Errorf("expected includes %v, got %v", includes, mockRepo.lastIncludes)
	}
}

func TestListGamesByTeamID_Success(t *testing.T) {
	mockData := []models.GameResponse{
		createMockGameResponse(1),
	}
	mockRepo := &MockGameRepo{mockGamesResponse: mockData}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	teamID := int64(5)

	results, err := svc.ListGamesByTeamID(ctx, teamID, nil)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(results) != 1 {
		t.Errorf("expected 1 game, got %d", len(results))
	}
	if mockRepo.lastTeamID != teamID {
		t.Errorf("expected teamID %d, got %d", teamID, mockRepo.lastTeamID)
	}
}

func TestListGamesByTeamID_Error(t *testing.T) {
	expectedErr := errors.New("database error")
	mockRepo := &MockGameRepo{mockErr: expectedErr}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	teamID := int64(5)

	_, err := svc.ListGamesByTeamID(ctx, teamID, nil)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if mockRepo.lastTeamID != teamID {
		t.Errorf("expected teamID %d, got %d", teamID, mockRepo.lastTeamID)
	}
}

func TestGetGame_Success(t *testing.T) {
	mockData := createMockGameResponse(1)
	mockRepo := &MockGameRepo{mockGameResponse: mockData}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameID := int64(1)
	includes := []string{"teams"}

	result, err := svc.GetGame(ctx, gameID, includes)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if result.ID != gameID {
		t.Errorf("expected game ID %d, got %d", gameID, result.ID)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
	if len(mockRepo.lastIncludes) != 1 || mockRepo.lastIncludes[0] != "teams" {
		t.Errorf("expected includes %v, got %v", includes, mockRepo.lastIncludes)
	}
}

func TestGetGame_Error(t *testing.T) {
	expectedErr := errors.New("game not found")
	mockRepo := &MockGameRepo{mockErr: expectedErr}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameID := int64(999)
	includes := []string{}

	_, err := svc.GetGame(ctx, gameID, includes)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
}

func TestCreateGameWithScore_Success(t *testing.T) {
	mockRepo := &MockGameRepo{createdGameID: 42}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameTime := time.Now()
	req := models.CreateGameWithScoreRequest{
		HomeTeamID: int64Ptr(1),
		AwayTeamID: int64Ptr(2),
		HomeScore:  int32Ptr(10),
		AwayScore:  int32Ptr(5),
		GameTime:   &gameTime,
	}

	id, err := svc.CreateGameWithScore(ctx, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if id != 42 {
		t.Errorf("expected game ID 42, got %d", id)
	}
	if mockRepo.lastCreateWithScoreReq == nil {
		t.Fatal("expected CreateGameWithScore to be called with request")
	}
	if *mockRepo.lastCreateWithScoreReq.HomeTeamID != 1 {
		t.Errorf("expected HomeTeamID 1, got %d", *mockRepo.lastCreateWithScoreReq.HomeTeamID)
	}
}

func TestCreateGameWithScore_Error(t *testing.T) {
	expectedErr := errors.New("insert failed")
	mockRepo := &MockGameRepo{mockErr: expectedErr}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameTime := time.Now()
	req := models.CreateGameWithScoreRequest{
		HomeTeamID: int64Ptr(1),
		AwayTeamID: int64Ptr(2),
		HomeScore:  int32Ptr(10),
		AwayScore:  int32Ptr(5),
		GameTime:   &gameTime,
	}

	_, err := svc.CreateGameWithScore(ctx, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

func TestCreateGameWithoutScore_Success(t *testing.T) {
	mockRepo := &MockGameRepo{createdGameID: 42}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	req := models.CreateGameWithoutScoreRequest{
		HomeTeamID: 1,
		AwayTeamID: 2,
		GameTime:   pgtype.Timestamp{Time: time.Now(), Valid: true},
	}

	id, err := svc.CreateGameWithoutScore(ctx, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if id != 42 {
		t.Errorf("expected game ID 42, got %d", id)
	}
	if mockRepo.lastCreateWithoutScoreReq == nil {
		t.Fatal("expected CreateGameWithoutScore to be called with request")
	}
	if mockRepo.lastCreateWithoutScoreReq.HomeTeamID != 1 {
		t.Errorf("expected HomeTeamID 1, got %d", mockRepo.lastCreateWithoutScoreReq.HomeTeamID)
	}
}

func TestCreateGameWithoutScore_Error(t *testing.T) {
	expectedErr := errors.New("insert failed")
	mockRepo := &MockGameRepo{mockErr: expectedErr}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	req := models.CreateGameWithoutScoreRequest{
		HomeTeamID: 1,
		AwayTeamID: 2,
		GameTime:   pgtype.Timestamp{Time: time.Now(), Valid: true},
	}

	_, err := svc.CreateGameWithoutScore(ctx, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
}

func TestUpdateGame_Success(t *testing.T) {
	mockRepo := &MockGameRepo{}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameID := int64(1)
	gameTime := time.Now()
	status := "completed"
	req := models.UpdateGameRequest{
		HomeTeamID: int64Ptr(1),
		AwayTeamID: int64Ptr(2),
		HomeScore:  int32Ptr(10),
		AwayScore:  int32Ptr(5),
		GameTime:   &gameTime,
		Status:     &status,
	}

	err := svc.UpdateGame(ctx, gameID, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
	if mockRepo.lastUpdateReq == nil {
		t.Fatal("expected UpdateGame to be called with request")
	}
	if *mockRepo.lastUpdateReq.HomeTeamID != 1 {
		t.Errorf("expected HomeTeamID 1, got %d", *mockRepo.lastUpdateReq.HomeTeamID)
	}
}

func TestUpdateGame_Error(t *testing.T) {
	expectedErr := errors.New("update failed")
	mockRepo := &MockGameRepo{mockErr: expectedErr}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameID := int64(1)
	gameTime := time.Now()
	status := "completed"
	req := models.UpdateGameRequest{
		HomeTeamID: int64Ptr(1),
		AwayTeamID: int64Ptr(2),
		HomeScore:  int32Ptr(10),
		AwayScore:  int32Ptr(5),
		GameTime:   &gameTime,
		Status:     &status,
	}

	err := svc.UpdateGame(ctx, gameID, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
}

func TestPartialUpdateGame_Success(t *testing.T) {
	mockRepo := &MockGameRepo{}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameID := int64(1)
	newScore := int32Ptr(15)
	req := models.PartialUpdateGameRequest{
		HomeScore: newScore,
	}

	err := svc.PartialUpdateGame(ctx, gameID, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
	if mockRepo.lastPartialUpdateReq == nil {
		t.Fatal("expected PartialUpdateGame to be called with request")
	}
	if *mockRepo.lastPartialUpdateReq.HomeScore != 15 {
		t.Errorf("expected HomeScore 15, got %d", *mockRepo.lastPartialUpdateReq.HomeScore)
	}
}

func TestPartialUpdateGame_Error(t *testing.T) {
	expectedErr := errors.New("update failed")
	mockRepo := &MockGameRepo{mockErr: expectedErr}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameID := int64(1)
	req := models.PartialUpdateGameRequest{
		HomeScore: int32Ptr(15),
	}

	err := svc.PartialUpdateGame(ctx, gameID, req)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
}

func TestDeleteGame_Success(t *testing.T) {
	mockRepo := &MockGameRepo{}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameID := int64(1)

	err := svc.DeleteGame(ctx, gameID)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
}

func TestDeleteGame_Error(t *testing.T) {
	expectedErr := errors.New("delete failed")
	mockRepo := &MockGameRepo{mockErr: expectedErr}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameID := int64(1)

	err := svc.DeleteGame(ctx, gameID)

	if err != expectedErr {
		t.Errorf("expected error %v, got %v", expectedErr, err)
	}
	if mockRepo.lastGameID != gameID {
		t.Errorf("expected gameID %d, got %d", gameID, mockRepo.lastGameID)
	}
}

func int64Ptr(i int64) *int64 {
	return &i
}

func int32Ptr(i int32) *int32 {
	return &i
}

func boolPtr(b bool) *bool {
	return &b
}

func TestCreateGameWithoutScore_PlayoffFlag(t *testing.T) {
	mockRepo := &MockGameRepo{createdGameID: 42}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	req := models.CreateGameWithoutScoreRequest{
		HomeTeamID: 1,
		AwayTeamID: 2,
		GameTime:   pgtype.Timestamp{Time: time.Now(), Valid: true},
		IsPlayoff:  true,
	}

	_, err := svc.CreateGameWithoutScore(ctx, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastCreateWithoutScoreReq == nil {
		t.Fatal("expected CreateGameWithoutScore to be called with request")
	}
	if !mockRepo.lastCreateWithoutScoreReq.IsPlayoff {
		t.Error("expected IsPlayoff true, got false")
	}
}

func TestUpdateGame_PlayoffFlag(t *testing.T) {
	mockRepo := &MockGameRepo{}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameID := int64(1)
	gameTime := time.Now()
	status := "scheduled"
	req := models.UpdateGameRequest{
		HomeTeamID: int64Ptr(1),
		AwayTeamID: int64Ptr(2),
		HomeScore:  int32Ptr(0),
		AwayScore:  int32Ptr(0),
		GameTime:   &gameTime,
		Status:     &status,
		IsPlayoff:  boolPtr(true),
	}

	err := svc.UpdateGame(ctx, gameID, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastUpdateReq == nil {
		t.Fatal("expected UpdateGame to be called with request")
	}
	if mockRepo.lastUpdateReq.IsPlayoff == nil {
		t.Fatal("expected IsPlayoff to be set")
	}
	if !*mockRepo.lastUpdateReq.IsPlayoff {
		t.Error("expected IsPlayoff true, got false")
	}
}

func TestPartialUpdateGame_PlayoffFlag(t *testing.T) {
	mockRepo := &MockGameRepo{}
	svc := NewGameService(mockRepo)
	ctx := context.Background()
	gameID := int64(1)
	req := models.PartialUpdateGameRequest{
		IsPlayoff: boolPtr(true),
	}

	err := svc.PartialUpdateGame(ctx, gameID, req)

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if mockRepo.lastPartialUpdateReq == nil {
		t.Fatal("expected PartialUpdateGame to be called with request")
	}
	if mockRepo.lastPartialUpdateReq.IsPlayoff == nil {
		t.Fatal("expected IsPlayoff to be set")
	}
	if !*mockRepo.lastPartialUpdateReq.IsPlayoff {
		t.Error("expected IsPlayoff true, got false")
	}
}

func TestListGames_ReturnsPlayoffFlag(t *testing.T) {
	game := createMockGameResponse(1)
	game.IsPlayoff = true
	mockRepo := &MockGameRepo{mockGamesResponse: []models.GameResponse{game}}
	svc := NewGameService(mockRepo)
	ctx := context.Background()

	games, err := svc.ListGames(ctx, []string{"teams"})

	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if len(games) != 1 {
		t.Fatalf("expected 1 game, got %d", len(games))
	}
	if !games[0].IsPlayoff {
		t.Error("expected IsPlayoff true, got false")
	}
}
