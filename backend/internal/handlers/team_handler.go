package handlers

import (
	"net/http"
	"strings"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-gonic/gin"
)

type TeamHandler struct {
	service service.TeamService
}

func NewTeamHandler(service service.TeamService) *TeamHandler {
	return &TeamHandler{
		service: service,
	}
}

func (h *TeamHandler) ListTeams(c *gin.Context) {
	includes := strings.Split(c.Query("include"), ",")
	teams, err := h.service.ListTeams(c.Request.Context(), includes)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to fetch teams",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": teams,
	})
}

func (h *TeamHandler) GetTeam(c *gin.Context) {
	teamID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team ID"})
		return
	}

	includes := strings.Split(c.Query("include"), ",")
	includePlayers := false
	for _, include := range includes {
		if include == "players" {
			includePlayers = true
			break
		}
	}

	team, err := h.service.GetTeam(c.Request.Context(), teamID, includePlayers)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch team"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": team})
}

func (h *TeamHandler) CreateTeam(c *gin.Context) {
	var team models.CreateTeamRequest
	if err := c.ShouldBindJSON(&team); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team data"})
		return
	}

	newTeamID, err := h.service.CreateTeam(c.Request.Context(), team)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create team"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"data": newTeamID})
}

func (h *TeamHandler) UpdateTeam(c *gin.Context) {
	teamID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team ID"})
		return
	}

	var team models.UpdateTeamRequest
	if err := c.ShouldBindJSON(&team); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team data"})
		return
	}

	err = h.service.UpdateTeam(c.Request.Context(), teamID, team)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update team"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": teamID})
}

func (h *TeamHandler) PartialUpdateTeam(c *gin.Context) {
	teamID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team ID"})
		return
	}

	var team models.PartialUpdateTeamRequest
	if err := c.ShouldBindJSON(&team); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team data"})
		return
	}

	err = h.service.PartialUpdateTeam(c.Request.Context(), teamID, team)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update team"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": teamID})
}

func (h *TeamHandler) DeleteTeam(c *gin.Context) {
	teamID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team ID"})
		return
	}

	err = h.service.DeleteTeam(c.Request.Context(), teamID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete team"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": teamID})
}

func (h *TeamHandler) ListTeamSchedule(c *gin.Context) {
	teamID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team ID"})
		return
	}

	games, err := h.service.ListTeamSchedule(c.Request.Context(), teamID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch team schedule"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": games})
}
