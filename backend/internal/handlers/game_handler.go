package handlers

import (
	"encoding/json"
	"net/http"
	"strings"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-gonic/gin"
)

type GameHandler struct {
	service service.GameService
}

func NewGameHandler(service service.GameService) *GameHandler {
	return &GameHandler{service: service}
}

func (h *GameHandler) ListGames(c *gin.Context) {
	teamIdStr := c.Query("teamId")
	includes := strings.Split(c.Query("include"), ",")
	if teamIdStr != "" {
		teamID, err := getIntQueryParam("teamId", c)
		if err != nil {
			logInvalidRequest(c, "Invalid teamId query parameter for game list", err)
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team ID"})
			return
		}
		games, err := h.service.ListGamesByTeamID(c.Request.Context(), teamID, includes)
		if err != nil {
			logRequestError(c, "Failed to list games by team", err, "team_id", teamID, "includes", includes)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch games"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"data": games})
		return
	}

	games, err := h.service.ListGames(c.Request.Context(), includes)
	if err != nil {
		logRequestError(c, "Failed to list games", err, "includes", includes)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch games"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": games,
	})
}

func (h *GameHandler) GetGame(c *gin.Context) {
	gameID, err := getIntPathParam("id", c)
	if err != nil {
		logInvalidRequest(c, "Invalid game ID in path", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game ID"})
		return
	}

	includes := strings.Split(c.Query("include"), ",")

	game, err := h.service.GetGame(c.Request.Context(), gameID, includes)
	if err != nil {
		logRequestError(c, "Failed to fetch game", err, "game_id", gameID, "includes", includes)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch game"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": game})
}

func (h *GameHandler) CreateGame(c *gin.Context) {
	// A body may carry scores or may not. Probe for the score keys first, because a
	// body with scores must never fall through to the scoreless insert: that silently
	// drops the scores the caller sent. The probe looks for the keys, not for a value,
	// so an explicit null still counts as a score and is rejected below.
	probe := make(map[string]json.RawMessage)
	if err := c.ShouldBindBodyWithJSON(&probe); err != nil {
		logInvalidRequest(c, "Invalid create game request body", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game data"})
		return
	}

	_, hasHomeScore := probe["homeScore"]
	_, hasAwayScore := probe["awayScore"]
	if hasHomeScore || hasAwayScore {
		var gameWithScore models.CreateGameWithScoreRequest
		if err := c.ShouldBindBodyWithJSON(&gameWithScore); err != nil {
			logInvalidRequest(c, "Invalid create game request (with score)", err,
				"has_home_score", hasHomeScore,
				"has_away_score", hasAwayScore,
			)
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game data"})
			return
		}

		newGameID, err := h.service.CreateGameWithScore(c.Request.Context(), gameWithScore)
		if err != nil {
			logRequestError(c, "Failed to create game with score", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create game"})
			return
		}
		logAction(c, "Game created", "game_id", newGameID, "with_score", true)
		c.JSON(http.StatusCreated, gin.H{"data": newGameID})
		return
	}

	var gameWithoutScore models.CreateGameWithoutScoreRequest
	if err := c.ShouldBindBodyWithJSON(&gameWithoutScore); err != nil {
		logInvalidRequest(c, "Invalid create game request (without score)", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game data"})
		return
	}

	newGameID, err := h.service.CreateGameWithoutScore(c.Request.Context(), gameWithoutScore)
	if err != nil {
		logRequestError(c, "Failed to create game without score", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create game"})
		return
	}
	logAction(c, "Game created", "game_id", newGameID, "with_score", false)

	c.JSON(http.StatusCreated, gin.H{"data": newGameID})
}

func (h *GameHandler) UpdateGame(c *gin.Context) {
	gameID, err := getIntPathParam("id", c)
	if err != nil {
		logInvalidRequest(c, "Invalid game ID in path", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game ID"})
		return
	}

	var game models.UpdateGameRequest
	if err := c.ShouldBindJSON(&game); err != nil {
		logInvalidRequest(c, "Invalid update game request", err, "game_id", gameID)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game data"})
		return
	}

	err = h.service.UpdateGame(c.Request.Context(), gameID, game)
	if err != nil {
		logRequestError(c, "Failed to update game", err, "game_id", gameID)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update game"})
		return
	}
	logAction(c, "Game updated", "game_id", gameID)

	c.JSON(http.StatusNoContent, gin.H{})
}

func (h *GameHandler) PartialUpdateGame(c *gin.Context) {
	gameID, err := getIntPathParam("id", c)
	if err != nil {
		logInvalidRequest(c, "Invalid game ID in path", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game ID"})
		return
	}

	var game models.PartialUpdateGameRequest
	if err := c.ShouldBindJSON(&game); err != nil {
		logInvalidRequest(c, "Invalid partial update game request", err, "game_id", gameID)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game data"})
		return
	}

	err = h.service.PartialUpdateGame(c.Request.Context(), gameID, game)
	if err != nil {
		logRequestError(c, "Failed to partially update game", err, "game_id", gameID)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update game"})
		return
	}
	logAction(c, "Game partially updated", "game_id", gameID)

	c.JSON(http.StatusNoContent, gin.H{})
}

func (h *GameHandler) DeleteGame(c *gin.Context) {
	gameID, err := getIntPathParam("id", c)
	if err != nil {
		logInvalidRequest(c, "Invalid game ID in path", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game ID"})
		return
	}

	err = h.service.DeleteGame(c.Request.Context(), gameID)
	if err != nil {
		logRequestError(c, "Failed to delete game", err, "game_id", gameID)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete game"})
		return
	}
	logAction(c, "Game deleted", "game_id", gameID)

	c.JSON(http.StatusOK, gin.H{"data": gameID})
}

func (h *GameHandler) BackupGames(c *gin.Context) {
	err := h.service.BackupGames(c.Request.Context())
	if err != nil {
		logRequestError(c, "Failed to back up games", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to backup games"})
		return
	}
	logAction(c, "Games backed up")

	c.JSON(http.StatusOK, gin.H{"message": "Games backed up successfully"})
}

func (h *GameHandler) BackupAndDeleteGames(c *gin.Context) {
	// ideally, we would like to do this inside a transaction, but that would require
	// some refactoring of the repository layer. We will do this later
	err := h.service.BackupGames(c.Request.Context())
	if err != nil {
		logRequestError(c, "Failed to back up games before reset; no games were deleted", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to backup games"})
		return
	}
	if err := h.service.DeleteAllGames(c.Request.Context()); err != nil {
		logRequestError(c, "Failed to delete games after backup; backup succeeded", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete games after backup"})
		return
	}
	logAction(c, "Games backed up and deleted")

	c.JSON(http.StatusOK, gin.H{"message": "Games backed up successfully"})
}

func (h *GameHandler) CreateBulkGames(c *gin.Context) {
	var games []models.CreateGameWithoutScoreRequest
	if err := c.ShouldBindJSON(&games); err != nil {
		logInvalidRequest(c, "Invalid bulk create games request", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game data"})
		return
	}

	err := h.service.CreateBulkGames(c.Request.Context(), games)
	if err != nil {
		// Inserts are not transactional: games before the failing one remain.
		logRequestError(c, "Failed to bulk create games", err, "requested_count", len(games))
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create games"})
		return
	}
	logAction(c, "Games bulk created", "count", len(games))

	c.JSON(http.StatusCreated, gin.H{"message": "Games created successfully"})
}

func (h *GameHandler) DeleteAllGames(c *gin.Context) {
	err := h.service.DeleteAllGames(c.Request.Context())
	if err != nil {
		logRequestError(c, "Failed to delete all games", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete all games"})
		return
	}
	logAction(c, "All games deleted")

	c.JSON(http.StatusOK, gin.H{"message": "All games deleted successfully"})
}
