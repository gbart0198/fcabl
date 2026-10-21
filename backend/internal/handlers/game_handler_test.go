package handlers

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gin-gonic/gin"
)

type mockGameService struct {
	createdWithScore    *models.CreateGameWithScoreRequest
	createdWithoutScore *models.CreateGameWithoutScoreRequest
	updated             *models.UpdateGameRequest
	partiallyUpdated    *models.PartialUpdateGameRequest
}

func (m *mockGameService) ListGames(ctx context.Context, includes []string) ([]models.GameResponse, error) {
	return nil, nil
}

func (m *mockGameService) ListGamesByTeamID(ctx context.Context, teamID int64, includes []string) ([]models.GameResponse, error) {
	return nil, nil
}

func (m *mockGameService) GetGame(ctx context.Context, gameID int64, includes []string) (models.GameResponse, error) {
	return models.GameResponse{}, nil
}

func (m *mockGameService) CreateGameWithScore(ctx context.Context, game models.CreateGameWithScoreRequest) (int64, error) {
	m.createdWithScore = &game
	return 1, nil
}

func (m *mockGameService) CreateGameWithoutScore(ctx context.Context, game models.CreateGameWithoutScoreRequest) (int64, error) {
	m.createdWithoutScore = &game
	return 2, nil
}

func (m *mockGameService) CreateBulkGames(ctx context.Context, games []models.CreateGameWithoutScoreRequest) error {
	return nil
}

func (m *mockGameService) UpdateGame(ctx context.Context, gameID int64, game models.UpdateGameRequest) error {
	m.updated = &game
	return nil
}

func (m *mockGameService) PartialUpdateGame(ctx context.Context, gameID int64, game models.PartialUpdateGameRequest) error {
	m.partiallyUpdated = &game
	return nil
}

func (m *mockGameService) DeleteGame(ctx context.Context, gameID int64) error { return nil }

func (m *mockGameService) BackupGames(ctx context.Context) error { return nil }

func (m *mockGameService) DeleteAllGames(ctx context.Context) error { return nil }

func setupGameRouter(svc *mockGameService) *gin.Engine {
	gin.SetMode(gin.TestMode)
	h := NewGameHandler(svc)
	r := gin.New()
	r.POST("/api/game", h.CreateGame)
	r.PUT("/api/game/:id", h.UpdateGame)
	r.PATCH("/api/game/:id", h.PartialUpdateGame)
	return r
}

func gameRequest(t *testing.T, r *gin.Engine, method, path string, body any) *httptest.ResponseRecorder {
	t.Helper()
	b, _ := json.Marshal(body)
	req := httptest.NewRequest(method, path, bytes.NewBuffer(b))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func TestCreateGame_WithoutScores_CreatesScorelessGame(t *testing.T) {
	svc := &mockGameService{}
	r := setupGameRouter(svc)

	w := gameRequest(t, r, http.MethodPost, "/api/game", map[string]any{
		"homeTeamId": 1,
		"awayTeamId": 2,
		"gameTime":   "2026-06-15T19:00:00Z",
	})

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", w.Code)
	}
	if svc.createdWithScore != nil {
		t.Error("expected the scoreless insert to be used")
	}
	if svc.createdWithoutScore == nil {
		t.Fatal("expected CreateGameWithoutScore to be called")
	}
	if svc.createdWithoutScore.HomeTeamID != 1 || svc.createdWithoutScore.AwayTeamID != 2 {
		t.Errorf("expected team ids 1 and 2, got %d and %d",
			svc.createdWithoutScore.HomeTeamID, svc.createdWithoutScore.AwayTeamID)
	}
}

func TestCreateGame_ZeroScores_CreatesGameWithScore(t *testing.T) {
	svc := &mockGameService{}
	r := setupGameRouter(svc)

	w := gameRequest(t, r, http.MethodPost, "/api/game", map[string]any{
		"homeTeamId": 1,
		"awayTeamId": 2,
		"gameTime":   "2026-06-15T19:00:00Z",
		"homeScore":  0,
		"awayScore":  0,
	})

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", w.Code)
	}
	if svc.createdWithoutScore != nil {
		t.Error("expected the scored insert to be used")
	}
	if svc.createdWithScore == nil {
		t.Fatal("expected CreateGameWithScore to be called")
	}
	if *svc.createdWithScore.HomeScore != 0 || *svc.createdWithScore.AwayScore != 0 {
		t.Errorf("expected a 0-0 score, got %d-%d",
			*svc.createdWithScore.HomeScore, *svc.createdWithScore.AwayScore)
	}
}

func TestCreateGame_NegativeScore_Returns400AndCreatesNothing(t *testing.T) {
	svc := &mockGameService{}
	r := setupGameRouter(svc)

	w := gameRequest(t, r, http.MethodPost, "/api/game", map[string]any{
		"homeTeamId": 1,
		"awayTeamId": 2,
		"gameTime":   "2026-06-15T19:00:00Z",
		"homeScore":  3,
		"awayScore":  -1,
	})

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
	if svc.createdWithScore != nil || svc.createdWithoutScore != nil {
		t.Error("expected no game to be created for an invalid score")
	}
}

func TestCreateGame_OneScoreOnly_Returns400(t *testing.T) {
	svc := &mockGameService{}
	r := setupGameRouter(svc)

	w := gameRequest(t, r, http.MethodPost, "/api/game", map[string]any{
		"homeTeamId": 1,
		"awayTeamId": 2,
		"gameTime":   "2026-06-15T19:00:00Z",
		"homeScore":  3,
	})

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
	if svc.createdWithScore != nil || svc.createdWithoutScore != nil {
		t.Error("expected no game to be created when only one score is sent")
	}
}

func TestCreateGame_NullScores_Returns400(t *testing.T) {
	svc := &mockGameService{}
	r := setupGameRouter(svc)

	w := gameRequest(t, r, http.MethodPost, "/api/game", map[string]any{
		"homeTeamId": 1,
		"awayTeamId": 2,
		"gameTime":   "2026-06-15T19:00:00Z",
		"homeScore":  nil,
		"awayScore":  nil,
	})

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
	if svc.createdWithScore != nil || svc.createdWithoutScore != nil {
		t.Error("expected no game to be created for a null score")
	}
}

func TestCreateGame_PlayoffFlag_IsPassedThrough(t *testing.T) {
	svc := &mockGameService{}
	r := setupGameRouter(svc)

	w := gameRequest(t, r, http.MethodPost, "/api/game", map[string]any{
		"homeTeamId": 1,
		"awayTeamId": 2,
		"gameTime":   "2026-06-15T19:00:00Z",
		"isPlayoff":  true,
	})

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", w.Code)
	}
	if svc.createdWithoutScore == nil {
		t.Fatal("expected CreateGameWithoutScore to be called")
	}
	if !svc.createdWithoutScore.IsPlayoff {
		t.Error("expected IsPlayoff true")
	}
}

func TestUpdateGame_PlayoffFlag_IsPassedThrough(t *testing.T) {
	svc := &mockGameService{}
	r := setupGameRouter(svc)

	w := gameRequest(t, r, http.MethodPut, "/api/game/7", map[string]any{
		"homeTeamId": 1,
		"awayTeamId": 2,
		"gameTime":   "2026-06-15T19:00:00Z",
		"homeScore":  0,
		"awayScore":  0,
		"status":     "completed",
		"isPlayoff":  true,
	})

	if w.Code != http.StatusNoContent {
		t.Fatalf("expected 204, got %d", w.Code)
	}
	if svc.updated == nil {
		t.Fatal("expected UpdateGame to be called")
	}
	if svc.updated.IsPlayoff == nil || !*svc.updated.IsPlayoff {
		t.Error("expected IsPlayoff true")
	}
}

func TestUpdateGame_WithoutPlayoffFlag_KeepsStoredValue(t *testing.T) {
	svc := &mockGameService{}
	r := setupGameRouter(svc)

	w := gameRequest(t, r, http.MethodPut, "/api/game/7", map[string]any{
		"homeTeamId": 1,
		"awayTeamId": 2,
		"gameTime":   "2026-06-15T19:00:00Z",
		"homeScore":  0,
		"awayScore":  0,
		"status":     "completed",
	})

	if w.Code != http.StatusNoContent {
		t.Fatalf("expected 204, got %d", w.Code)
	}
	if svc.updated == nil {
		t.Fatal("expected UpdateGame to be called")
	}
	if svc.updated.IsPlayoff != nil {
		t.Error("expected IsPlayoff to stay unset so the stored value is kept")
	}
}

func TestPartialUpdateGame_PlayoffFlag_IsPassedThrough(t *testing.T) {
	svc := &mockGameService{}
	r := setupGameRouter(svc)

	w := gameRequest(t, r, http.MethodPatch, "/api/game/7", map[string]any{
		"isPlayoff": false,
	})

	if w.Code != http.StatusNoContent {
		t.Fatalf("expected 204, got %d", w.Code)
	}
	if svc.partiallyUpdated == nil {
		t.Fatal("expected PartialUpdateGame to be called")
	}
	if svc.partiallyUpdated.IsPlayoff == nil || *svc.partiallyUpdated.IsPlayoff {
		t.Error("expected IsPlayoff false")
	}
}
