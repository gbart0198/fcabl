package middleware

import (
	"log/slog"
	"net/http"
	"strconv"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gin-gonic/gin"
)

// AuthMiddleware validates JWT tokens from HTTP-only cookies
func AuthMiddleware(jwtService auth.JWTService) gin.HandlerFunc {
	return func(c *gin.Context) {
		token, err := c.Cookie("auth_token")
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Authentication required"})
			c.Abort()
			return
		}

		claims, err := jwtService.ValidateToken(token)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			c.Abort()
			return
		}

		// Store user info in context for handlers to use
		c.Set("userID", claims.UserID)
		c.Set("userEmail", claims.Email)
		c.Set("userRole", claims.Role)

		c.Next()
	}
}

// AdminMiddleware checks if user has admin role
func AdminMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, exists := c.Get("userRole")

		if !exists || role != "admin" {
			c.JSON(http.StatusForbidden, gin.H{"error": "Admin access required"})
			c.Abort()
			return
		}
		c.Next()
	}
}

// UserMiddleware checks if user has permissions to access the route and modify
// user data. It allows access if the user is an admin or if the user is modifying their own
// data (e.g., accessing /users/:id where :id matches their user ID).
func UserMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, roleExists := c.Get("userRole")
		callerIDVal, callerIDExists := c.Get("userID")
		if !callerIDExists || !roleExists {
			c.JSON(http.StatusForbidden, gin.H{"error": "User access required"})
			c.Abort()
			return
		}

		callerID, ok := callerIDVal.(int64)
		if !ok {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID in token"})
			c.Abort()
			return
		}

		targetIDStr := c.Param("id")
		if targetIDStr == "" {
			slog.Info("UserMiddleware - no target ID, user access granted")
			c.Next()
			return
		}

		targetID, err := strconv.ParseInt(targetIDStr, 10, 64)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid target ID in path."})
			c.Abort()
			return
		}

		// if user is admin, allow access to all routes
		if roleExists && role == "admin" {
			slog.Info("UserMiddleware - admin access granted")
			c.Next()
			return
		}

		// otherwise, check if user is accessing their own data
		if callerID != targetID {
			slog.Info("UserMiddleware - user access denied", "callerID", callerID, "targetID", targetID)
			c.JSON(http.StatusForbidden, gin.H{"error": "User access required"})
			c.Abort()
			return
		}

		c.Next()
	}
}
