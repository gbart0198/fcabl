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
	userID, userIdErr := getIntQueryParam("userId", c)
	includes := strings.Split(c.Query("include"), ",")
	var filterAttrs []any
	if gameIdErr == nil {
		filterAttrs = []any{"game_id", gameID}
		response, err = h.service.ListGameDetailsByGameID(c.Request.Context(), gameID, includes)
	} else if teamIdErr == nil {
		filterAttrs = []any{"team_id", teamID}
		response, err = h.service.ListGameDetailsByTeamID(c.Request.Context(), teamID)
	} else if userIdErr == nil {
		filterAttrs = []any{"target_user_id", userID}
		response, err = h.service.ListGameDetailsByUserID(c.Request.Context(), userID, includes)
	} else {
		response, err = h.service.ListGameDetails(c.Request.Context(), includes)
	}

	if err != nil {
		logRequestError(c, "Failed to list game details", err,
			append(filterAttrs, "includes", includes)...,
		)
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
		logInvalidRequest(c, "Invalid create game detail request", err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid game detail data",
		})
		return
	}

	detail, err := h.service.CreateGameDetail(c.Request.Context(), req)
	if err != nil {
		logRequestError(c, "Failed to create game detail", err,
			"game_id", req.GameID,
			"target_user_id", req.UserID,
		)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to create game detail",
		})
		return
	}
	logAction(c, "Game detail created",
		"game_detail_id", detail,
		"game_id", req.GameID,
		"target_user_id", req.UserID,
	)

	c.JSON(http.StatusCreated, gin.H{
		"data": detail,
	})
}

func (h *GameDetailHandler) UpdateGameDetailsScore(c *gin.Context) {
	var req models.UpdateGameDetailScoreRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		logInvalidRequest(c, "Invalid update game detail score request", err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid game detail data",
		})
		return
	}

	err := h.service.UpdateGameDetailsScore(c.Request.Context(), req)
	if err != nil {
		logRequestError(c, "Failed to update game detail score", err,
			"game_id", req.GameID,
			"target_user_id", req.UserID,
		)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to update game detail score",
		})
		return
	}
	logAction(c, "Game detail score updated",
		"game_id", req.GameID,
		"target_user_id", req.UserID,
		"score", *req.Score,
	)

	c.JSON(http.StatusNoContent, gin.H{})
}

func (h *GameDetailHandler) DeleteGameDetailByID(c *gin.Context) {
	id, err := getIntPathParam("id", c)
	if err != nil {
		logInvalidRequest(c, "Invalid game detail ID in path", err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid game detail ID",
		})
		return
	}

	err = h.service.DeleteGameDetail(c.Request.Context(), id)
	if err != nil {
		logRequestError(c, "Failed to delete game detail", err, "game_detail_id", id)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to delete game detail",
		})
		return
	}
	logAction(c, "Game detail deleted", "game_detail_id", id)

	c.JSON(http.StatusOK, gin.H{
		"data": id,
	})
}

func (h *GameDetailHandler) DeleteGameDetails(c *gin.Context) {
	gameIDstr := c.Query("gameId")
	userIDstr := c.Query("userId")
	if gameIDstr != "" && userIDstr != "" {
		gameID, err := getIntQueryParam("gameId", c)
		if err != nil {
			logInvalidRequest(c, "Invalid gameId query parameter", err)
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid game ID",
			})
			return
		}
		userID, err := getIntQueryParam("userId", c)
		if err != nil {
			logInvalidRequest(c, "Invalid userId query parameter", err)
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid user ID",
			})
			return
		}
		err = h.service.DeleteGameDetailsByGameAndUser(c.Request.Context(), gameID, userID)
		if err != nil {
			logRequestError(c, "Failed to delete game details for game and user", err, "game_id", gameID, "target_user_id", userID)
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to delete game details",
			})
			return
		}
		logAction(c, "Game details deleted for game and user", "game_id", gameID, "target_user_id", userID)
		c.JSON(http.StatusOK, gin.H{})
	} else if userIDstr != "" {
		userID, err := getIntQueryParam("userId", c)
		if err != nil {
			logInvalidRequest(c, "Invalid userId query parameter", err)
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid user ID",
			})
			return
		}
		err = h.service.DeleteGameDetailsByUser(c.Request.Context(), userID)
		if err != nil {
			logRequestError(c, "Failed to delete game details for user", err, "target_user_id", userID)
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to delete game details",
			})
			return
		}
		logAction(c, "Game details deleted for user", "target_user_id", userID)
		c.JSON(http.StatusOK, gin.H{})
	} else if gameIDstr != "" {
		gameID, err := getIntQueryParam("gameId", c)
		if err != nil {
			logInvalidRequest(c, "Invalid gameId query parameter", err)
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "Invalid game ID",
			})
			return
		}
		err = h.service.DeleteGameDetailsByGame(c.Request.Context(), gameID)
		if err != nil {
			logRequestError(c, "Failed to delete game details for game", err, "game_id", gameID)
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": "Failed to delete game details",
			})
			return
		}
		logAction(c, "Game details deleted for game", "game_id", gameID)
		c.JSON(http.StatusOK, gin.H{})
		return
	} else {
		logInvalidRequest(c, "Delete game details request missing filter", ErrParamEmpty)
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Either gameId or userId query parameter must be provided",
		})
		return
	}

}
