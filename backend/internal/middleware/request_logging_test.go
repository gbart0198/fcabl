package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gin-gonic/gin"
	"golang.org/x/time/rate"
)

func TestRequestContextMiddleware_GeneratesRequestIDWhenMissing(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(RequestContextMiddleware())
	r.GET("/test", func(c *gin.Context) {
		requestID, exists := c.Get("requestID")
		if !exists {
			t.Fatalf("expected requestID in gin context")
		}
		if requestID == "" {
			t.Fatalf("expected non-empty requestID in gin context")
		}

		ctxRequestID := observability.RequestIDFromContext(c.Request.Context())
		if ctxRequestID == "" {
			t.Fatalf("expected requestID in request context")
		}

		c.Status(http.StatusNoContent)
	})

	req := httptest.NewRequest(http.MethodGet, "/test", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusNoContent {
		t.Fatalf("expected 204, got %d", w.Code)
	}

	requestID := w.Header().Get(observability.RequestIDHeader)
	if requestID == "" {
		t.Fatalf("expected %s response header to be set", observability.RequestIDHeader)
	}
}

func TestRequestContextMiddleware_ReusesProvidedRequestID(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(RequestContextMiddleware())
	r.GET("/test", func(c *gin.Context) {
		ctxRequestID := observability.RequestIDFromContext(c.Request.Context())
		if ctxRequestID != "req-123" {
			t.Fatalf("expected request context to use provided request id, got %q", ctxRequestID)
		}
		c.Status(http.StatusNoContent)
	})

	req := httptest.NewRequest(http.MethodGet, "/test", nil)
	req.Header.Set(observability.RequestIDHeader, "req-123")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Header().Get(observability.RequestIDHeader) != "req-123" {
		t.Fatalf("expected response to echo provided request id, got %q", w.Header().Get(observability.RequestIDHeader))
	}
}

func TestRateLimitMiddleware_Returns429AndKeepsRequestID(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(RequestContextMiddleware())
	limiter := NewIpRateLimiter("test", rate.Every(time.Hour), 1)
	r.GET("/test", RateLimitMiddleware(limiter), func(c *gin.Context) {
		c.Status(http.StatusNoContent)
	})

	firstReq := httptest.NewRequest(http.MethodGet, "/test", nil)
	firstReq.RemoteAddr = "203.0.113.1:1234"
	firstRes := httptest.NewRecorder()
	r.ServeHTTP(firstRes, firstReq)

	if firstRes.Code != http.StatusNoContent {
		t.Fatalf("expected first request to pass with 204, got %d", firstRes.Code)
	}

	secondReq := httptest.NewRequest(http.MethodGet, "/test", nil)
	secondReq.RemoteAddr = "203.0.113.1:1234"
	secondRes := httptest.NewRecorder()
	r.ServeHTTP(secondRes, secondReq)

	if secondRes.Code != http.StatusTooManyRequests {
		t.Fatalf("expected second request to be rate limited with 429, got %d", secondRes.Code)
	}

	if secondRes.Header().Get(observability.RequestIDHeader) == "" {
		t.Fatalf("expected rate-limited response to include %s header", observability.RequestIDHeader)
	}
}
