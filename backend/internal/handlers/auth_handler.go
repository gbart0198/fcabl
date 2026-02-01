package handlers

import (
	"log/slog"
	"net/http"

	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-gonic/gin"
)

type AuthHandler struct {
	service service.AuthService
	config  *config.Config
}

func NewAuthHandler(service service.AuthService, cfg *config.Config) *AuthHandler {
	return &AuthHandler{
		service: service,
		config:  cfg,
	}
}

func (h *AuthHandler) Register(c *gin.Context) {
	var req models.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.Warn("Invalid registration request", "error", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid registration data"})
		return
	}

	authResponse, err := h.service.Register(c.Request.Context(), req)
	if err != nil {
		slog.Error("Registration failed", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Set HTTP-only cookie
	setAuthCookie(c, authResponse.Token, h.config.JWTExpirationHours)

	// Return response (token is in HTTP-only cookie, not in body)
	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"user": authResponse.User,
		},
	})
}

func (h *AuthHandler) Login(c *gin.Context) {
	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.Warn("Invalid login request", "error", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid login data"})
		return
	}

	authResponse, err := h.service.Login(c.Request.Context(), req)
	if err != nil {
		slog.Error("Login failed", "error", err)
		if err.Error() == "invalid credentials" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		}
		return
	}

	// Set HTTP-only cookie
	setAuthCookie(c, authResponse.Token, h.config.JWTExpirationHours)

	// Return response (token is in HTTP-only cookie, not in body)
	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"user": authResponse.User,
		},
	})
}

func (h *AuthHandler) VerifyToken(c *gin.Context) {
	// Try to get token from cookie first
	token, err := c.Cookie("auth_token")
	if err != nil {
		// If not in cookie, check request body
		var req models.VerifyTokenRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "No token provided"})
			return
		}
		token = req.Token
	}

	user, err := h.service.VerifyToken(c.Request.Context(), token)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": user})
}

func (h *AuthHandler) Logout(c *gin.Context) {
	clearAuthCookie(c)
	c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Logged out successfully"}})
}

func (h *AuthHandler) RequestPasswordReset(c *gin.Context) {
	var req models.RequestPasswordResetRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	resetToken, err := h.service.RequestPasswordReset(c.Request.Context(), req.Email)
	if err != nil {
		slog.Error("Password reset request failed", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"message":    "If the email exists, a reset link has been sent",
			"resetToken": resetToken, // REMOVE IN PRODUCTION - only for development
		},
	})
}

func (h *AuthHandler) ResetPassword(c *gin.Context) {
	var req models.ResetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	if err := h.service.ResetPassword(c.Request.Context(), req.Token, req.Password); err != nil {
		slog.Error("Password reset failed", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Password reset successfully"}})
}

func setAuthCookie(c *gin.Context, token string, expirationHours int) {
	c.SetCookie(
		"auth_token",
		token,
		expirationHours*3600,
		"/",
		"",
		false,
		true,
	)
}

func clearAuthCookie(c *gin.Context) {
	c.SetCookie(
		"auth_token",
		"",
		-1,
		"/",
		"",
		false,
		true,
	)
}
