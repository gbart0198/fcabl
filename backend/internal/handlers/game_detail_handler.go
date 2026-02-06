package handlers

import (
	"net/http"
	"strings"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-gonic/gin"
)

type GameDetailHandler struct {
	service service.GameDetailService
}

func NewGameDetailHandler(service service.GameDetailService) *GameDetailHandler {
	return &GameDetailHandler{service: service}
}

func (h *GameDetailHandler) ListGameDetails(c *gin.Context) {
	var response []models.GameDetailResponse
	var err error
	gameID, gameIdErr := getIntQueryParam("gameId", c)
	teamID, teamIdErr := getIntQueryParam("teamId", c)
	playerID, playerIdErr := getIntQueryParam("playerId", c)
	includes := strings.Split(c.Query("include"), ",")
	if gameIdErr == nil {
		response, err = h.service.ListGameDetailsByGameID(c.Request.Context(), gameID, includes)
	} else if teamIdErr == nil {
		response, err = h.service.ListGameDetailsByTeamID(c.Request.Context(), teamID, includes)
	} else if playerIdErr == nil {
		response, err = h.service.ListGameDetailsByPlayerID(c.Request.Context(), playerID, includes)
	} else {
		response, err = h.service.ListGameDetails(c.Request.Context(), includes)
	}

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to fetch game details",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": response,
	})
}

func (h *GameDetailHandler) CreateGameDetail(c *gin.Context) {
	var req models.CreateGameDetailRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid game detail data",
		})
		return
	}

	detail, err := h.service.CreateGameDetail(c.Request.Context(), req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to create game detail",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"data": detail,
	})
}

func (h *GameDetailHandler) UpdateGameDetailsScore(c *gin.Context) {
	var req models.UpdateGameDetailScoreRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid game detail data",
		})
		return
	}

	err := h.service.UpdateGameDetailsScore(c.Request.Context(), req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to update game detail score",
		})
		return
	}

	c.JSON(http.StatusNoContent, gin.H{})
}

func (h *GameDetailHandler) DeleteGameDetailByID(c *gin.Context) {
	id, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid game detail ID",
		})
		return
	}

	err = h.service.DeleteGameDetail(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to delete game detail",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": id,
	})
}

func (h *GameDetailHandler) DeleteGameDetails(c *gin.Context) {
	gameIDstr := c.Query("gameId")
	playerIDstr := c.Query("playerId")
	if gameIDstr != "" && playerIDstr != "" {
		gameID, err := getIntQueryParam("gameId", c)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid game ID",
			})
			return
		}
		playerID, err := getIntQueryParam("playerId", c)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid player ID",
			})
			return
		}
		err = h.service.DeleteGameDetailsByGameAndPlayer(c.Request.Context(), gameID, playerID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to delete game details",
			})
			return
		}
		c.JSON(http.StatusOK, gin.H{})
	} else if playerIDstr != "" {
		playerID, err := getIntQueryParam("playerId", c)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid player ID",
			})
			return
		}
		err = h.service.DeleteGameDetailsByPlayer(c.Request.Context(), playerID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to delete game details",
			})
			return
		}
		c.JSON(http.StatusOK, gin.H{})
	} else if gameIDstr != "" {
		gameID, err := getIntQueryParam("gameId", c)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid game ID",
			})
			return
		}
		err = h.service.DeleteGameDetailsByGame(c.Request.Context(), gameID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to delete game details",
			})
			return
		}
		c.JSON(http.StatusOK, gin.H{})
		return
	} else {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Either gameId or playerId query parameter must be provided",
		})
		return
	}

}
