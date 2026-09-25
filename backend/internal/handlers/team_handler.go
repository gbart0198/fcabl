package handlers

import (
	"log/slog"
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

	team, err := h.service.GetTeam(c.Request.Context(), teamID, includes)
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

	c.JSON(http.StatusNoContent, gin.H{})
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

	c.JSON(http.StatusNoContent, gin.H{})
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

func (h *TeamHandler) GetTeamStats(c *gin.Context) {
	teamID, err := getIntPathParam("id", c)
	slog.Info("GetTeamStats called", "teamID", teamID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team ID"})
		return
	}

	stats, err := h.service.GetTeamStats(c.Request.Context(), teamID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch team stats"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": stats})
}

func (h *TeamHandler) GetTeamRoster(c *gin.Context) {
	teamID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team ID"})
		return
	}

	roster, err := h.service.GetTeamRoster(c.Request.Context(), teamID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch team roster"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": roster})

}

func (h *TeamHandler) GetTeamSchedule(c *gin.Context) {
	teamID, err := getIntPathParam("id", c)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid team ID"})
		return
	}

	games, err := h.service.GetTeamSchedule(c.Request.Context(), teamID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch team schedule"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": games})
}
