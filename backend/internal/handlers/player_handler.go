package handlers

import (
	"errors"
	"net/http"
	"strings"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-gonic/gin"
)

type PlayerHandler struct {
	service service.PlayerService
}

func NewPlayerHandler(service service.PlayerService) *PlayerHandler {
	return &PlayerHandler{service: service}
}

func (h *PlayerHandler) ListPlayers(c *gin.Context) {
	includes := strings.Split(c.Query("include"), ",")
	for _, include := range includes {
		if include == "user" {
			players, err := h.service.ListPlayersWithUsers(c.Request.Context())
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch players"})
				return
			}
			c.JSON(http.StatusOK, gin.H{"data": players})
			return
		}
	}

	var userID, teamID *int64

	if uid, err := getIntQueryParam("userId", c); err == nil {
		userID = &uid
	} else if !errors.Is(err, ErrParamEmpty) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid userId parameter"})
		return
	}

	if tid, err := getIntQueryParam("teamId", c); err == nil {
		teamID = &tid
	} else if !errors.Is(err, ErrParamEmpty) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid teamId parameter"})
		return
	}

	players, err := h.service.ListPlayers(c.Request.Context(), userID, teamID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch players"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": players})
}

func (h *PlayerHandler) GetPlayer(c *gin.Context) {
	playerID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid player ID"})
		return
	}

	includes := strings.Split(c.Query("include"), ",")
	for _, include := range includes {
		if include == "team" {
			player, err := h.service.GetPlayerWithTeam(c.Request.Context(), playerID)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch player"})
				return
			}
			c.JSON(http.StatusOK, gin.H{"data": player})
			return
		}
		if include == "user" {
			player, err := h.service.GetPlayerWithUser(c.Request.Context(), playerID)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch player"})
				return
			}
			c.JSON(http.StatusOK, gin.H{"data": player})
			return
		}
	}

	player, err := h.service.GetPlayer(c.Request.Context(), playerID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch player"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": player})
}

func (h *PlayerHandler) CreatePlayer(c *gin.Context) {
	var player models.CreatePlayerRequest
	if err := c.ShouldBindJSON(&player); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid player data"})
		return
	}

	createdPlayer, err := h.service.CreatePlayer(c.Request.Context(), player)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create player"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"data": createdPlayer})
}

func (h *PlayerHandler) UpdatePlayer(c *gin.Context) {
	playerID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid player ID"})
		return
	}

	var player models.UpdatePlayerRequest
	if err := c.ShouldBindJSON(&player); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid player data"})
		return
	}

	err = h.service.UpdatePlayer(c.Request.Context(), playerID, player)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update player"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": playerID})
}

func (h *PlayerHandler) DeletePlayer(c *gin.Context) {
	playerID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid player ID"})
		return
	}

	err = h.service.DeletePlayer(c.Request.Context(), playerID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete player"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": playerID})
}

func (h *PlayerHandler) UpdatePlayerTeam(c *gin.Context) {
	playerID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid player ID"})
		return
	}

	var req models.UpdatePlayerTeamRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team data"})
		return
	}

	err = h.service.UpdatePlayerTeam(c.Request.Context(), playerID, req.TeamID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update player team"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": playerID})
}

func (h *PlayerHandler) UpdatePlayerRegistrationStatus(c *gin.Context) {
	playerID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid player ID"})
		return
	}

	var req models.UpdatePlayerRegistrationFeeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid registration fee data"})
		return
	}

	err = h.service.UpdatePlayerRegistrationStatus(c.Request.Context(), playerID, req.FeeRemainder)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update registration status"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": playerID})
}
