package middleware

import (
	"log/slog"
	"net/http"
	"strconv"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gin-gonic/gin"
)

// AuthMiddleware validates JWT tokens from HTTP-only cookies
func AuthMiddleware(jwtService auth.JWTService) gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx := c.Request.Context()
		token, err := c.Cookie("auth_token")
		if err != nil {
			slog.WarnContext(ctx, "Authentication cookie missing",
				observability.AppendContextFields(ctx,
					"method", c.Request.Method,
					"path", c.Request.URL.Path,
				)...,
			)
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Authentication required"})
			c.Abort()
			return
		}

		claims, err := jwtService.ValidateToken(token)
		if err != nil {
			slog.WarnContext(ctx, "Authentication token validation failed",
				observability.AppendContextFields(ctx,
					"method", c.Request.Method,
					"path", c.Request.URL.Path,
					"error", err,
				)...,
			)
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			c.Abort()
			return
		}

		// Store user info in context for handlers to use
		c.Set("userID", claims.UserID)
		c.Set("userEmail", claims.Email)
		c.Set("userRole", claims.Role)
		c.Request = c.Request.WithContext(observability.WithUserID(ctx, claims.UserID))
		observability.SetSentryUser(ctx, claims.UserID)

		c.Next()
	}
}

// AdminMiddleware checks if user has admin role
func AdminMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx := c.Request.Context()
		role, exists := c.Get("userRole")

		if !exists || role != "admin" {
			fields := observability.AppendContextFields(ctx, "path", c.Request.URL.Path)
			if roleStr, ok := role.(string); ok {
				fields = append(fields, "role", roleStr)
			}
			slog.WarnContext(ctx, "Admin access denied", fields...)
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
		ctx := c.Request.Context()
		role, roleExists := c.Get("userRole")
		callerIDVal, callerIDExists := c.Get("userID")
		if !callerIDExists || !roleExists {
			slog.WarnContext(ctx, "User access denied: missing caller context",
				observability.AppendContextFields(ctx, "path", c.Request.URL.Path)...,
			)
			c.JSON(http.StatusForbidden, gin.H{"error": "User access required"})
			c.Abort()
			return
		}

		callerID, ok := callerIDVal.(int64)
		if !ok {
			slog.ErrorContext(ctx, "Invalid caller user ID type in context",
				observability.AppendContextFields(ctx,
					"path", c.Request.URL.Path,
					"caller_id_type", slog.AnyValue(callerIDVal).Kind(),
				)...,
			)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID in token"})
			c.Abort()
			return
		}

		targetIDStr := c.Param("id")
		if targetIDStr == "" {
			c.Next()
			return
		}

		targetID, err := strconv.ParseInt(targetIDStr, 10, 64)
		if err != nil {
			slog.WarnContext(ctx, "Invalid target user ID in path",
				observability.AppendContextFields(ctx,
					"path", c.Request.URL.Path,
					"target_id", targetIDStr,
				)...,
			)
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid target ID in path."})
			c.Abort()
			return
		}

		// if user is admin, allow access to all routes
		if roleExists && role == "admin" {
			c.Next()
			return
		}

		// otherwise, check if user is accessing their own data
		if callerID != targetID {
			slog.WarnContext(ctx, "User access denied: caller does not own target resource",
				observability.AppendContextFields(ctx,
					"caller_id", callerID,
					"target_id", targetID,
				)...,
			)
			c.JSON(http.StatusForbidden, gin.H{"error": "User access required"})
			c.Abort()
			return
		}

		c.Next()
	}
}
