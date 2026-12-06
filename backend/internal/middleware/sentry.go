package middleware

import (
	"github.com/gbart/fcabl-api/internal/observability"
	sentrygin "github.com/getsentry/sentry-go/gin"
	"github.com/gin-gonic/gin"
)

// SentryScopeMiddleware tags the request's Sentry scope with the request ID so
// Sentry issues can be matched to log lines. It must run after sentrygin.New,
// which attaches the hub. AuthMiddleware adds the user ID later in the chain.
func SentryScopeMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if hub := sentrygin.GetHubFromContext(c); hub != nil {
			if requestID := observability.RequestIDFromContext(c.Request.Context()); requestID != "" {
				hub.Scope().SetTag("request_id", requestID)
			}
		}
		c.Next()
	}
}
