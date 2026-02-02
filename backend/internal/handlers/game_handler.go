package handlers

import (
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
	if teamIdStr != "" {
		teamID, err := getIntQueryParam("teamId", c)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team ID"})
			return
		}
		games, err := h.service.ListGamesByTeamID(c.Request.Context(), teamID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch games"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"data": games})
		return
	}

	includes := strings.Split(c.Query("include"), ",")
	for _, include := range includes {
		if include == "teams" {
			games, err := h.service.ListGamesWithTeams(c.Request.Context())
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch games"})
				return
			}
			c.JSON(http.StatusOK, gin.H{"data": games})
			return
		}
	}

	games, err := h.service.ListGames(c.Request.Context())
	if err != nil {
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
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game ID"})
		return
	}

	includes := strings.Split(c.Query("include"), ",")
	for _, include := range includes {
		if include == "teams" {
			game, err := h.service.GetGameWithTeams(c.Request.Context(), gameID)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch games"})
				return
			}
			c.JSON(http.StatusOK, gin.H{"data": game})
			return
		}
	}

	game, err := h.service.GetGame(c.Request.Context(), gameID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch game"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": game})
}

func (h *GameHandler) CreateGame(c *gin.Context) {
	var gameWithScore models.CreateGameWithScoreRequest
	if err := c.ShouldBindJSON(&gameWithScore); err == nil {
		newGameID, err := h.service.CreateGameWithScore(c.Request.Context(), gameWithScore)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create game"})
			return
		}
		c.JSON(http.StatusCreated, gin.H{"data": newGameID})
		return
	}

	var gameWithoutScore models.CreateGameWithoutScoreRequest
	if err := c.ShouldBindJSON(&gameWithoutScore); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game data"})
		return
	}

	newGameID, err := h.service.CreateGameWithoutScore(c.Request.Context(), gameWithoutScore)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create game"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"data": newGameID})
}

func (h *GameHandler) UpdateGame(c *gin.Context) {
	gameID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game ID"})
		return
	}

	var game models.UpdateGameRequest
	if err := c.ShouldBindJSON(&game); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game data"})
		return
	}

	err = h.service.UpdateGame(c.Request.Context(), gameID, game)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update game"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": gameID})
}

func (h *GameHandler) PartialUpdateGame(c *gin.Context) {
	gameID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game ID"})
		return
	}

	var game models.PartialUpdateGameRequest
	if err := c.ShouldBindJSON(&game); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game data"})
		return
	}

	err = h.service.PartialUpdateGame(c.Request.Context(), gameID, game)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update game"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": gameID})
}

func (h *GameHandler) DeleteGame(c *gin.Context) {
	gameID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid game ID"})
		return
	}

	err = h.service.DeleteGame(c.Request.Context(), gameID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete game"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": gameID})
}
