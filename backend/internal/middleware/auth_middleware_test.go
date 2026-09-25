package middleware

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gin-gonic/gin"
)

// ---------------------------------------------------------------------------
// Mock: JWTService
// ---------------------------------------------------------------------------

type mockJWTService struct {
	validateResult *auth.Claims
	validateErr    error
}

func (m *mockJWTService) GenerateToken(userID int64, email, role string) (string, error) {
	return "", nil
}

func (m *mockJWTService) ValidateToken(tokenString string) (*auth.Claims, error) {
	return m.validateResult, m.validateErr
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

func init() {
	gin.SetMode(gin.TestMode)
}

// newRouter builds a minimal Gin router with the supplied middleware and a
// trivial downstream handler that always returns 200.
func newRouter(mw ...gin.HandlerFunc) *gin.Engine {
	r := gin.New()
	r.GET("/test", append(mw, func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})...)
	// Route with :id param for UserMiddleware tests.
	r.GET("/test/:id", append(mw, func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})...)
	return r
}

func doGet(r *gin.Engine, path string, cookies ...*http.Cookie) *httptest.ResponseRecorder {
	req := httptest.NewRequest(http.MethodGet, path, nil)
	for _, c := range cookies {
		req.AddCookie(c)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func authCookie(token string) *http.Cookie {
	return &http.Cookie{Name: "auth_token", Value: token}
}

// ---------------------------------------------------------------------------
// AuthMiddleware tests
// ---------------------------------------------------------------------------

func TestAuthMiddleware_NoCookie_Returns401(t *testing.T) {
	svc := &mockJWTService{}
	r := newRouter(AuthMiddleware(svc))

	w := doGet(r, "/test") // no cookie

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d", w.Code)
	}
}

func TestAuthMiddleware_InvalidToken_Returns401(t *testing.T) {
	svc := &mockJWTService{validateErr: errors.New("token expired")}
	r := newRouter(AuthMiddleware(svc))

	w := doGet(r, "/test", authCookie("bad.token"))

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d", w.Code)
	}
}

func TestAuthMiddleware_ValidToken_SetsContextAndContinues(t *testing.T) {
	claims := &auth.Claims{UserID: 7, Email: "alice@example.com", Role: "player"}
	svc := &mockJWTService{validateResult: claims}

	// Use a custom downstream that reads context values.
	r := gin.New()
	r.GET("/test", AuthMiddleware(svc), func(c *gin.Context) {
		userID, _ := c.Get("userID")
		email, _ := c.Get("userEmail")
		role, _ := c.Get("userRole")
		c.JSON(http.StatusOK, gin.H{
			"userID":    userID,
			"userEmail": email,
			"userRole":  role,
		})
	})

	w := doGet(r, "/test", authCookie("valid.token"))

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}
	body := w.Body.String()
	if body == "" {
		t.Error("expected non-empty body")
	}
	// Verify context values were passed through.
	if !contains(body, "alice@example.com") {
		t.Errorf("expected email in context, body: %s", body)
	}
	if !contains(body, "player") {
		t.Errorf("expected role in context, body: %s", body)
	}
}

func TestAuthMiddleware_AbortsPreventsDownstream(t *testing.T) {
	svc := &mockJWTService{validateErr: errors.New("invalid")}
	called := false
	r := gin.New()
	r.GET("/test", AuthMiddleware(svc), func(c *gin.Context) {
		called = true
		c.Status(http.StatusOK)
	})

	w := doGet(r, "/test", authCookie("bad"))

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d", w.Code)
	}
	if called {
		t.Error("downstream handler must not be called after auth abort")
	}
}

// ---------------------------------------------------------------------------
// AdminMiddleware tests
// ---------------------------------------------------------------------------

func TestAdminMiddleware_NoRoleInContext_Returns403(t *testing.T) {
	r := gin.New()
	// AdminMiddleware alone — no AuthMiddleware, so "userRole" is never set.
	r.GET("/test", AdminMiddleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	w := doGet(r, "/test")

	if w.Code != http.StatusForbidden {
		t.Errorf("expected 403, got %d", w.Code)
	}
}

func TestAdminMiddleware_playerRole_Returns403(t *testing.T) {
	claims := &auth.Claims{UserID: 1, Email: "user@example.com", Role: "player"}
	jwtSvc := &mockJWTService{validateResult: claims}

	r := newRouter(AuthMiddleware(jwtSvc), AdminMiddleware())

	w := doGet(r, "/test", authCookie("tok"))

	if w.Code != http.StatusForbidden {
		t.Errorf("expected 403, got %d", w.Code)
	}
}

func TestAdminMiddleware_AdminRole_Passes(t *testing.T) {
	claims := &auth.Claims{UserID: 2, Email: "admin@example.com", Role: "admin"}
	jwtSvc := &mockJWTService{validateResult: claims}

	r := newRouter(AuthMiddleware(jwtSvc), AdminMiddleware())

	w := doGet(r, "/test", authCookie("tok"))

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}
}

// ---------------------------------------------------------------------------
// UserMiddleware tests
// ---------------------------------------------------------------------------

func TestUserMiddleware_NoCallerID_Returns403(t *testing.T) {
	// No AuthMiddleware → userID / userRole never set.
	r := gin.New()
	r.GET("/test/:id", UserMiddleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	w := doGet(r, "/test/5")

	if w.Code != http.StatusForbidden {
		t.Errorf("expected 403, got %d", w.Code)
	}
}

func TestUserMiddleware_AdminBypassesOwnershipCheck(t *testing.T) {
	// Admin accessing another user's resource.
	claims := &auth.Claims{UserID: 1, Email: "admin@example.com", Role: "admin"}
	jwtSvc := &mockJWTService{validateResult: claims}

	r := gin.New()
	r.GET("/test/:id", AuthMiddleware(jwtSvc), UserMiddleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	w := doGet(r, "/test/99", authCookie("tok")) // admin accessing user 99

	if w.Code != http.StatusOK {
		t.Errorf("expected 200 for admin, got %d", w.Code)
	}
}

func TestUserMiddleware_UserAccessesOwnResource_Passes(t *testing.T) {
	claims := &auth.Claims{UserID: 5, Email: "me@example.com", Role: "player"}
	jwtSvc := &mockJWTService{validateResult: claims}

	r := gin.New()
	r.GET("/test/:id", AuthMiddleware(jwtSvc), UserMiddleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	w := doGet(r, "/test/5", authCookie("tok")) // same ID

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}
}

func TestUserMiddleware_UserAccessesOtherResource_Returns403(t *testing.T) {
	claims := &auth.Claims{UserID: 5, Email: "me@example.com", Role: "player"}
	jwtSvc := &mockJWTService{validateResult: claims}

	r := gin.New()
	r.GET("/test/:id", AuthMiddleware(jwtSvc), UserMiddleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	w := doGet(r, "/test/6", authCookie("tok")) // different ID

	if w.Code != http.StatusForbidden {
		t.Errorf("expected 403, got %d", w.Code)
	}
}

func TestUserMiddleware_NoIDParam_Passes(t *testing.T) {
	// When there is no :id param, UserMiddleware should allow through.
	claims := &auth.Claims{UserID: 3, Email: "me@example.com", Role: "player"}
	jwtSvc := &mockJWTService{validateResult: claims}

	r := gin.New()
	r.GET("/list", AuthMiddleware(jwtSvc), UserMiddleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	req := httptest.NewRequest(http.MethodGet, "/list", nil)
	req.AddCookie(authCookie("tok"))
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200 for no-param route, got %d", w.Code)
	}
}

func TestUserMiddleware_InvalidIDParam_Returns400(t *testing.T) {
	claims := &auth.Claims{UserID: 5, Email: "me@example.com", Role: "player"}
	jwtSvc := &mockJWTService{validateResult: claims}

	r := gin.New()
	r.GET("/test/:id", AuthMiddleware(jwtSvc), UserMiddleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	w := doGet(r, "/test/notanumber", authCookie("tok"))

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for non-numeric ID, got %d", w.Code)
	}
}

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

func contains(s, sub string) bool {
	return len(s) >= len(sub) && (s == sub || len(sub) == 0 ||
		func() bool {
			for i := 0; i <= len(s)-len(sub); i++ {
				if s[i:i+len(sub)] == sub {
					return true
				}
			}
			return false
		}())
}
