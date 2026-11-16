package middleware

import (
	"crypto/rand"
	"encoding/hex"
	"log/slog"
	"net/http"
	"sort"
	"strings"
	"time"

	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gin-gonic/gin"
)

func RequestContextMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		startedAt := time.Now()
		requestID := strings.TrimSpace(c.GetHeader(observability.RequestIDHeader))
		if requestID == "" {
			requestID = newRequestID()
		}

		ctx := observability.WithRequestID(c.Request.Context(), requestID)
		c.Request = c.Request.WithContext(ctx)
		c.Set("requestID", requestID)
		c.Header(observability.RequestIDHeader, requestID)

		slog.DebugContext(ctx, "request started",
			observability.AppendContextFields(ctx,
				"method", c.Request.Method,
				"path", c.Request.URL.Path,
				"query_keys", queryKeys(c.Request),
				"client_ip", c.ClientIP(),
				"user_agent", c.Request.UserAgent(),
			)...,
		)

		c.Next()

		if userIDValue, exists := c.Get("userID"); exists {
			if userID, ok := userIDValue.(int64); ok && userID > 0 {
				ctx = observability.WithUserID(ctx, userID)
				c.Request = c.Request.WithContext(ctx)
			}
		}

		fields := observability.AppendContextFields(ctx,
			"method", c.Request.Method,
			"path", c.Request.URL.Path,
			"route", c.FullPath(),
			"status", c.Writer.Status(),
			"duration", time.Since(startedAt),
			"client_ip", c.ClientIP(),
			"response_bytes", c.Writer.Size(),
		)

		switch status := c.Writer.Status(); {
		case status >= http.StatusInternalServerError:
			slog.ErrorContext(ctx, "request completed", fields...)
		case status >= http.StatusBadRequest:
			slog.WarnContext(ctx, "request completed", fields...)
		default:
			slog.InfoContext(ctx, "request completed", fields...)
		}
	}
}

func queryKeys(r *http.Request) []string {
	if r == nil || r.URL == nil {
		return nil
	}

	keys := make([]string, 0, len(r.URL.Query()))
	for key := range r.URL.Query() {
		keys = append(keys, key)
	}
	sort.Strings(keys)
	return keys
}

func newRequestID() string {
	b := make([]byte, 12)
	if _, err := rand.Read(b); err != nil {
		return time.Now().UTC().Format("20060102150405.000000000")
	}
	return hex.EncodeToString(b)
}
