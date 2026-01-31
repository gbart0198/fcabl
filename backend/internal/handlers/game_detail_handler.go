package handlers

import (
	"net/http"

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
	gameIDStr := c.Query("gameId")
	if gameIDStr != "" {
		gameID, err := getIntQueryParam("gameId", c)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid game ID",
			})
			return
		}
		details, err := h.service.ListGameDetailsByGameID(c.Request.Context(), gameID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to fetch game details",
			})
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"data": details,
		})
		return
	}

	details, err := h.service.ListGameDetails(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to fetch game details",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": details,
	})
}

func (h *GameDetailHandler) ListGameDetailsVerbose(c *gin.Context) {
	details, err := h.service.ListGameDetailsVerbose(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to fetch game details",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": details,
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

	c.JSON(http.StatusOK, gin.H{
		"data": "Score updated successfully",
	})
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
