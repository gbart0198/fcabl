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

// Self-contained fixture for the playoff flag pass-through tests. The names
// do not clash with the score-probe fixture in game_handler_test.go, which
// arrives with the score-validation change.
type playoffMockService struct {
	createdWithoutScore *models.CreateGameWithoutScoreRequest
	updated             *models.UpdateGameRequest
	partiallyUpdated    *models.PartialUpdateGameRequest
}

func (m *playoffMockService) ListGames(ctx context.Context, includes []string) ([]models.GameResponse, error) {
	return nil, nil
}

func (m *playoffMockService) ListGamesByTeamID(ctx context.Context, teamID int64, includes []string) ([]models.GameResponse, error) {
	return nil, nil
}

func (m *playoffMockService) GetGame(ctx context.Context, gameID int64, includes []string) (models.GameResponse, error) {
	return models.GameResponse{}, nil
}

func (m *playoffMockService) CreateGameWithScore(ctx context.Context, game models.CreateGameWithScoreRequest) (int64, error) {
	return 1, nil
}

func (m *playoffMockService) CreateGameWithoutScore(ctx context.Context, game models.CreateGameWithoutScoreRequest) (int64, error) {
	m.createdWithoutScore = &game
	return 2, nil
}

func (m *playoffMockService) CreateBulkGames(ctx context.Context, games []models.CreateGameWithoutScoreRequest) error {
	return nil
}

func (m *playoffMockService) UpdateGame(ctx context.Context, gameID int64, game models.UpdateGameRequest) error {
	m.updated = &game
	return nil
}

func (m *playoffMockService) PartialUpdateGame(ctx context.Context, gameID int64, game models.PartialUpdateGameRequest) error {
	m.partiallyUpdated = &game
	return nil
}

func (m *playoffMockService) DeleteGame(ctx context.Context, gameID int64) error { return nil }

func (m *playoffMockService) BackupGames(ctx context.Context) error { return nil }

func (m *playoffMockService) DeleteAllGames(ctx context.Context) error { return nil }

func setupGamePlayoffRouter(svc *playoffMockService) *gin.Engine {
	gin.SetMode(gin.TestMode)
	h := NewGameHandler(svc)
	r := gin.New()
	r.POST("/api/game", h.CreateGame)
	r.PUT("/api/game/:id", h.UpdateGame)
	r.PATCH("/api/game/:id", h.PartialUpdateGame)
	return r
}

func gamePlayoffRequest(t *testing.T, r *gin.Engine, method, path string, body any) *httptest.ResponseRecorder {
	t.Helper()
	b, _ := json.Marshal(body)
	req := httptest.NewRequest(method, path, bytes.NewBuffer(b))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func TestCreateGame_PlayoffFlag_IsPassedThrough(t *testing.T) {
	svc := &playoffMockService{}
	r := setupGamePlayoffRouter(svc)

	w := gamePlayoffRequest(t, r, http.MethodPost, "/api/game", map[string]any{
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
	svc := &playoffMockService{}
	r := setupGamePlayoffRouter(svc)

	w := gamePlayoffRequest(t, r, http.MethodPut, "/api/game/7", map[string]any{
		"homeTeamId": 1,
		"awayTeamId": 2,
		"gameTime":   "2026-06-15T19:00:00Z",
		"homeScore":  3,
		"awayScore":  2,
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
	svc := &playoffMockService{}
	r := setupGamePlayoffRouter(svc)

	w := gamePlayoffRequest(t, r, http.MethodPut, "/api/game/7", map[string]any{
		"homeTeamId": 1,
		"awayTeamId": 2,
		"gameTime":   "2026-06-15T19:00:00Z",
		"homeScore":  3,
		"awayScore":  2,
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
	svc := &playoffMockService{}
	r := setupGamePlayoffRouter(svc)

	w := gamePlayoffRequest(t, r, http.MethodPatch, "/api/game/7", map[string]any{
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
