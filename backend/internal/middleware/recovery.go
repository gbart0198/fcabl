package middleware

import (
	"errors"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"os"
	"runtime/debug"
	"strings"
	"syscall"

	"github.com/gin-gonic/gin"
)

// RecoveryMiddleware replaces gin.Recovery. Gin's built-in version dumps the
// raw request headers, including the auth_token and refresh_token cookies,
// to stderr on panic. This logs the panic and stack trace as one structured
// record carrying the request ID, and nothing from the headers or body.
//
// It must be registered after RequestContextMiddleware so the request ID is
// on the context and the request-completed line still records the 500.
func RecoveryMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			recovered := recover()
			if recovered == nil {
				return
			}

			ctx := c.Request.Context()
			brokenPipe := isBrokenPipe(recovered)

			fields := []any{
				"panic", fmt.Sprint(recovered),
				"method", c.Request.Method,
				"path", c.Request.URL.Path,
				"route", c.FullPath(),
			}

			if brokenPipe {
				// The client went away; there is no one to respond to and the
				// stack trace adds nothing.
				slog.WarnContext(ctx, "Client connection closed during response", fields...)
				c.Error(fmt.Errorf("%v", recovered)) //nolint:errcheck
				c.Abort()
				return
			}

			fields = append(fields, "stack", string(debug.Stack()))
			slog.ErrorContext(ctx, "Recovered from panic while handling request", fields...)
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Internal server error"})
		}()

		c.Next()
	}
}

func isBrokenPipe(recovered any) bool {
	err, ok := recovered.(error)
	if !ok {
		return false
	}
	if errors.Is(err, syscall.EPIPE) || errors.Is(err, syscall.ECONNRESET) {
		return true
	}
	var opErr *net.OpError
	if errors.As(err, &opErr) {
		var sysErr *os.SyscallError
		if errors.As(opErr.Err, &sysErr) {
			msg := strings.ToLower(sysErr.Error())
			return strings.Contains(msg, "broken pipe") || strings.Contains(msg, "connection reset by peer")
		}
	}
	return false
}
