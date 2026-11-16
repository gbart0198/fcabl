package middleware

import (
	"bytes"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gin-gonic/gin"
)

func TestRecoveryMiddleware_LogsPanicWithoutHeaders(t *testing.T) {
	var buf bytes.Buffer
	prev := slog.Default()
	slog.SetDefault(observability.NewLogger(observability.LoggerOptions{Format: "json", Writer: &buf}))
	t.Cleanup(func() { slog.SetDefault(prev) })

	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(RequestContextMiddleware())
	r.Use(RecoveryMiddleware())
	r.GET("/boom", func(c *gin.Context) {
		panic("kaboom")
	})

	req := httptest.NewRequest(http.MethodGet, "/boom", nil)
	req.Header.Set(observability.RequestIDHeader, "req-panic")
	req.Header.Set("Cookie", "auth_token=secret-jwt-value; refresh_token=secret-refresh")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500, got %d", w.Code)
	}

	out := buf.String()
	if !strings.Contains(out, "Recovered from panic") || !strings.Contains(out, "kaboom") {
		t.Fatalf("expected panic to be logged, got %s", out)
	}
	if !strings.Contains(out, `"request_id":"req-panic"`) {
		t.Errorf("expected panic log to carry request id, got %s", out)
	}
	if strings.Contains(out, "secret-jwt-value") || strings.Contains(out, "secret-refresh") {
		t.Errorf("cookie values leaked into logs: %s", out)
	}
	if !strings.Contains(out, `"status":500`) {
		t.Errorf("expected request completion log with status 500, got %s", out)
	}
}
