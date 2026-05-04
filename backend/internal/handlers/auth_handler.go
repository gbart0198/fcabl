package handlers

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"time"

	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"golang.org/x/oauth2"
	"golang.org/x/oauth2/google"
)

type AuthHandler struct {
	authService              service.AuthService
	userService              service.UserService
	emailVerificationService service.EmailVerificationService
	config                   *config.Config
}

func NewAuthHandler(authService service.AuthService, userService service.UserService, emailVerificationService service.EmailVerificationService, cfg *config.Config) *AuthHandler {
	return &AuthHandler{
		authService:              authService,
		userService:              userService,
		emailVerificationService: emailVerificationService,
		config:                   cfg,
	}
}

func (h *AuthHandler) Register(c *gin.Context) {
	var req models.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.Warn("Invalid registration request", "error", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid registration data"})
		return
	}

	authResponse, err := h.authService.Register(c.Request.Context(), req)
	if err != nil {
		slog.Error("Registration failed", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	setAuthCookie(c, authResponse.Token, h.config.JWTExpirationMinutes, h.config.SecureCookies)
	refreshToken, err := generateRefreshToken()
	if err != nil {
		slog.Error("Failed to generate refresh token", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "registration failed"})
		return
	}
	_, err = h.authService.CreateRefreshToken(c.Request.Context(), authResponse.User.ID, refreshToken,
		time.Now().Add(time.Duration(h.config.RefreshTokenExpirationDays)*24*time.Hour))
	if err != nil {
		slog.Error("Failed to create refresh token in database", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "registration failed"})
		return
	}
	setRefreshTokenCookie(c, refreshToken, h.config.RefreshTokenExpirationDays, h.config.SecureCookies)

	// Send verification email asynchronously so it does not delay the response.
	go func() {
		if err := h.emailVerificationService.CreateAndSendVerification(
			context.Background(),
			authResponse.User.ID,
			authResponse.User.Email,
			authResponse.User.FirstName,
		); err != nil {
			slog.Error("Failed to send verification email after registration",
				"userID", authResponse.User.ID, "error", err)
		}
	}()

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

	authResponse, err := h.authService.Login(c.Request.Context(), req)
	if err != nil {
		slog.Error("Login failed", "error", err)
		if err.Error() == "invalid credentials" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		}
		return
	}

	setAuthCookie(c, authResponse.Token, h.config.JWTExpirationMinutes, h.config.SecureCookies)
	refreshToken, err := generateRefreshToken()
	if err != nil {
		slog.Error("Failed to generate refresh token", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "registration failed"})
		return
	}
	_, err = h.authService.CreateRefreshToken(c.Request.Context(), authResponse.User.ID, refreshToken,
		time.Now().Add(time.Duration(h.config.RefreshTokenExpirationDays)*24*time.Hour))
	if err != nil {
		slog.Error("Failed to create refresh token in database", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "registration failed"})
		return
	}
	setRefreshTokenCookie(c, refreshToken, h.config.RefreshTokenExpirationDays, h.config.SecureCookies)

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"user": authResponse.User,
		},
	})
}

func (h *AuthHandler) VerifyToken(c *gin.Context) {
	token, err := c.Cookie("auth_token")
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "No token provided"})
		return
	}

	user, err := h.authService.VerifyToken(c.Request.Context(), token)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": user})
}

func (h *AuthHandler) Logout(c *gin.Context) {
	requestStart := time.Now()
	slog.Info("Logout request started", "clientIP", c.ClientIP())

	clearAuthCookies(c, h.config.SecureCookies)
	refreshToken, err := c.Cookie("refresh_token")
	if err != nil {
		slog.Warn("No refresh token provided", "err", err, "requestDuration", time.Since(requestStart)) // Still clear auth cookies and return success to prevent token fishing
		c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Logged out successfully"}})
		return
	}

	lookupStart := time.Now()
	slog.Info("Looking up refresh token during logout", "requestDuration", time.Since(requestStart))
	existingRefreshToken, err := h.authService.GetRefreshToken(c.Request.Context(), refreshToken)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			slog.Warn("Refresh token not found in database during logout", "lookupDuration", time.Since(lookupStart), "requestDuration", time.Since(requestStart))
			c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Logged out successfully"}})
		} else {
			slog.Error("Database error while verifying refresh token during logout", "error", err, "lookupDuration", time.Since(lookupStart), "requestDuration", time.Since(requestStart), "ctxErr", c.Request.Context().Err())
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to logout"})
		}
		return
	}
	slog.Info("Refresh token lookup completed during logout", "tokenID", existingRefreshToken.ID, "userID", existingRefreshToken.UserID, "lookupDuration", time.Since(lookupStart), "requestDuration", time.Since(requestStart))

	invalidateStart := time.Now()
	slog.Info("Invalidating refresh token family during logout", "tokenID", existingRefreshToken.ID, "userID", existingRefreshToken.UserID, "requestDuration", time.Since(requestStart))
	if err := h.authService.InvalidateRefreshTokenFamily(c.Request.Context(), existingRefreshToken.ID); err != nil {
		slog.Error("Failed to invalidate refresh token family during logout", "error", err, "tokenID", existingRefreshToken.ID, "userID", existingRefreshToken.UserID, "invalidateDuration", time.Since(invalidateStart), "requestDuration", time.Since(requestStart), "ctxErr", c.Request.Context().Err())
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to logout"})
		return
	}
	slog.Info("Logout request completed", "tokenID", existingRefreshToken.ID, "userID", existingRefreshToken.UserID, "invalidateDuration", time.Since(invalidateStart), "requestDuration", time.Since(requestStart))
	c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Logged out successfully"}})
}

func (h *AuthHandler) RequestPasswordReset(c *gin.Context) {
	var req models.RequestPasswordResetRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	_, err := h.authService.RequestPasswordReset(c.Request.Context(), req.Email)
	if err != nil {
		slog.Error("Password reset request failed", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"message": "If the email exists, a reset link has been sent",
		},
	})
}

func (h *AuthHandler) ResetPassword(c *gin.Context) {
	var req models.ResetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	if err := h.authService.ResetPassword(c.Request.Context(), req.Token, req.Password); err != nil {
		slog.Warn("Password reset failed", "error", err)
		status := http.StatusInternalServerError
		var badRequestErr service.BadRequestError
		if errors.As(err, &badRequestErr) {
			status = http.StatusBadRequest
		}
		c.JSON(status, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Password reset successfully"}})
}

// VerifyEmail handles POST /api/auth/verify-email.
// It is intentionally unauthenticated — the user may not have an active session
// when they click the link in the email.
func (h *AuthHandler) VerifyEmail(c *gin.Context) {
	var req models.VerifyEmailRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "token is required"})
		return
	}

	if err := h.emailVerificationService.VerifyEmail(c.Request.Context(), req.Token); err != nil {
		slog.Warn("Email verification failed", "error", err)
		status := http.StatusBadRequest
		c.JSON(status, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Email verified successfully"}})
}

func (h *AuthHandler) ResendVerification(c *gin.Context) {
	var req models.ResendVerificationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid resend verification request"})
		return
	}

	callerIDVal, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Authentication required"})
		return
	}

	callerID, ok := callerIDVal.(int64)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID in token"})
		return
	}

	roleVal, exists := c.Get("userRole")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Authentication required"})
		return
	}

	role, ok := roleVal.(string)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user role in token"})
		return
	}

	if role != "admin" && callerID != req.UserID {
		c.JSON(http.StatusForbidden, gin.H{"error": "User access required"})
		return
	}

	user, err := h.userService.GetUserByID(c.Request.Context(), req.UserID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		} else {
			slog.Error("Failed to fetch user for resend verification", "userID", req.UserID, "error", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to resend verification email"})
		}
		return
	}

	if user.Email != req.Email {
		c.JSON(http.StatusForbidden, gin.H{"error": "Email does not match authenticated user"})
		return
	}

	if user.EmailVerified {
		c.JSON(http.StatusConflict, gin.H{"error": "Email is already verified"})
		return
	}

	if err := h.emailVerificationService.ResendVerification(c.Request.Context(), user.ID, user.Email, user.FirstName); err != nil {
		if errors.Is(err, service.ErrVerificationResendTooSoon) {
			c.JSON(http.StatusTooManyRequests, gin.H{"error": err.Error()})
			return
		}
		slog.Error("Failed to resend verification email", "userID", user.ID, "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to resend verification email"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Verification email sent"}})
}

func (h *AuthHandler) RefreshAccessToken(c *gin.Context) {
	refreshToken, err := c.Cookie("refresh_token")
	if err != nil {
		slog.Error("No refresh token provided", "error", err)
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Access Denied"})
		return
	}

	existingRefreshToken, err := h.authService.GetRefreshToken(c.Request.Context(), refreshToken)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			slog.Warn("Refresh token not found in database")
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Access Denied"})
		} else {
			slog.Error("Database error while verifying refresh token", "error", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refresh token"})
		}
		return
	}
	// verify the refresh token is not expired and valid
	if existingRefreshToken.ExpiresAt.Before(time.Now()) || !existingRefreshToken.Valid {
		slog.Warn("Attempted to use invalid refresh token.", "refreshTokenID",
			existingRefreshToken.ID, "userID", existingRefreshToken.UserID)
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Access Denied"})

		if err := h.authService.InvalidateRefreshTokenFamily(c.Request.Context(), existingRefreshToken.ID); err != nil {
			slog.Error("Failed to invalidate refresh token family after expired token used", "error", err)
		}
		return
	}

	// refresh token is valid and not expired, generate a new refresh token and invalidate the old refresh token in the database
	newRefreshToken, err := generateRefreshToken()
	if err != nil {
		slog.Error("Failed to generate new refresh token", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refresh token"})
		return
	}
	expiry := time.Now().Add(time.Duration(h.config.RefreshTokenExpirationDays) * 24 * time.Hour)
	if _, err := h.authService.CreateNextRefreshToken(c.Request.Context(), existingRefreshToken.UserID, newRefreshToken,
		expiry, existingRefreshToken.ID); err != nil {
		slog.Error("Failed to create next refresh token in database", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refresh token"})
		return
	}

	user, err := h.userService.GetUserByID(c.Request.Context(), existingRefreshToken.UserID)
	if err != nil {
		slog.Error("Failed to fetch user for refresh token", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refresh token"})
		return
	}

	// generate a new JWT access token for the user
	authResponse, err := h.authService.GenerateAccessToken(c.Request.Context(), user)
	if err != nil {
		slog.Error("Failed to generate new access token", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refresh token"})
		return
	}

	setAuthCookie(c, authResponse.Token, h.config.JWTExpirationMinutes, h.config.SecureCookies)
	setRefreshTokenCookie(c, newRefreshToken, h.config.RefreshTokenExpirationDays, h.config.SecureCookies)

	c.JSON(http.StatusNoContent, gin.H{})
}

// googleOAuthConfig builds an oauth2.Config from the server config.
func (h *AuthHandler) googleOAuthConfig() *oauth2.Config {
	return &oauth2.Config{
		ClientID:     h.config.GoogleClientID,
		ClientSecret: h.config.GoogleClientSecret,
		RedirectURL:  h.config.GoogleRedirectURL,
		Scopes: []string{
			"https://www.googleapis.com/auth/userinfo.email",
			"https://www.googleapis.com/auth/userinfo.profile",
		},
		Endpoint: google.Endpoint,
	}
}

// generateOAuthState creates a cryptographically random state string.
func generateOAuthState() (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return base64.URLEncoding.EncodeToString(b), nil
}

// GoogleOAuthRedirect initiates the Google OAuth flow.
// GET /api/auth/google
func (h *AuthHandler) GoogleOAuthRedirect(c *gin.Context) {
	state, err := generateOAuthState()
	if err != nil {
		slog.Error("Failed to generate OAuth state", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to initiate login"})
		return
	}

	// Store state in a short-lived cookie for CSRF protection.
	// Secure flag mirrors the global config: false for local HTTP dev, true in production.
	c.SetCookie("oauth_state", state, 300, "/", "", h.config.SecureCookies, true)

	url := h.googleOAuthConfig().AuthCodeURL(state, oauth2.AccessTypeOnline)
	c.Redirect(http.StatusTemporaryRedirect, url)
}

// googleUserInfo is the subset of data we need from the Google userinfo API.
type googleUserInfo struct {
	Sub           string `json:"sub"`
	Email         string `json:"email"`
	GivenName     string `json:"given_name"`
	FamilyName    string `json:"family_name"`
	EmailVerified bool   `json:"email_verified"`
}

// GoogleOAuthCallback handles the callback from Google after user consent.
// GET /api/auth/google/callback
func (h *AuthHandler) GoogleOAuthCallback(c *gin.Context) {
	// Validate CSRF state.
	cookieState, err := c.Cookie("oauth_state")
	if err != nil || cookieState != c.Query("state") {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid OAuth state"})
		return
	}
	// Clear the state cookie immediately.
	c.SetCookie("oauth_state", "", -1, "/", "", h.config.SecureCookies, true)

	code := c.Query("code")
	if code == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing authorization code"})
		return
	}

	oauthCfg := h.googleOAuthConfig()
	googleToken, err := oauthCfg.Exchange(c.Request.Context(), code)
	if err != nil {
		slog.Error("Failed to exchange OAuth code", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to exchange authorization code"})
		return
	}

	// Fetch user info from Google.
	resp, err := oauthCfg.Client(context.Background(), googleToken).Get("https://www.googleapis.com/oauth2/v3/userinfo")
	if err != nil {
		slog.Error("Failed to fetch Google user info", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch user info"})
		return
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		slog.Error("Failed to read Google user info response", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to read user info"})
		return
	}

	var info googleUserInfo
	if err := json.Unmarshal(body, &info); err != nil {
		slog.Error("Failed to parse Google user info", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to parse user info"})
		return
	}

	if info.Sub == "" || info.Email == "" {
		slog.Error("Google user info missing required fields", "info", fmt.Sprintf("%+v", info))
		c.JSON(http.StatusInternalServerError, gin.H{"error": "incomplete user info from Google"})
		return
	}

	authResponse, err := h.authService.GoogleLogin(c.Request.Context(), info.Sub, info.Email, info.GivenName, info.FamilyName, info.EmailVerified)
	if err != nil {
		slog.Error("GoogleLogin service error", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "authentication failed"})
		return
	}

	setAuthCookie(c, authResponse.Token, h.config.JWTExpirationMinutes, h.config.SecureCookies)
	refreshToken, err := generateRefreshToken()
	if err != nil {
		slog.Error("Failed to generate refresh token", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "registration failed"})
		return
	}
	_, err = h.authService.CreateRefreshToken(c.Request.Context(), authResponse.User.ID, refreshToken,
		time.Now().Add(time.Duration(h.config.RefreshTokenExpirationDays)*24*time.Hour))
	if err != nil {
		slog.Error("Failed to create refresh token in database", "error", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "registration failed"})
		return
	}
	setRefreshTokenCookie(c, refreshToken, h.config.RefreshTokenExpirationDays, h.config.SecureCookies)

	c.Redirect(http.StatusFound, h.config.FrontendURL)
}

func setAuthCookie(c *gin.Context, token string, expirationMinutes int, secure bool) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     "auth_token",
		Value:    token,
		MaxAge:   expirationMinutes * 60,
		Path:     "/",
		Secure:   secure,
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
	})
}

func clearAuthCookies(c *gin.Context, secure bool) {
	authCookie := &http.Cookie{
		Name:     "auth_token",
		Value:    "",
		MaxAge:   -1,
		Path:     "/",
		Secure:   secure,
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
	}
	refreshCookie := &http.Cookie{
		Name:     "refresh_token",
		Value:    "",
		MaxAge:   -1,
		Path:     "/api/auth",
		Secure:   secure,
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
	}
	c.SetCookieData(authCookie)
	c.SetCookieData(refreshCookie)
}

func setRefreshTokenCookie(c *gin.Context, token string, expirationTimeDays int, secure bool) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     "refresh_token",
		Value:    token,
		MaxAge:   expirationTimeDays * 86400,
		Path:     "/api/auth",
		Secure:   secure,
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
	})
}

func generateRefreshToken() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return base64.URLEncoding.EncodeToString(b), nil
}
