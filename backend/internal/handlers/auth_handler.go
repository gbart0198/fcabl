package handlers

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"time"

	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/observability"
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
	ctx := c.Request.Context()
	slog.InfoContext(ctx, "Registration request received")

	var req models.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.WarnContext(ctx, "Invalid registration request",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid registration data"})
		return
	}

	authResponse, err := h.authService.Register(ctx, req)
	if err != nil {
		slog.ErrorContext(ctx, "Registration failed",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	setAuthCookie(c, authResponse.Token, h.config.JWTExpirationMinutes, h.config.SecureCookies)
	refreshToken, err := generateRefreshToken()
	if err != nil {
		slog.ErrorContext(ctx, "Failed to generate refresh token during registration",
			observability.AppendContextFields(ctx,
				"user_id", authResponse.User.ID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Registration failed. Please contact support."})
		return
	}
	_, err = h.authService.CreateRefreshToken(ctx, authResponse.User.ID, refreshToken,
		time.Now().Add(time.Duration(h.config.RefreshTokenExpirationDays)*24*time.Hour))
	if err != nil {
		slog.ErrorContext(ctx, "Failed to persist refresh token during registration",
			observability.AppendContextFields(ctx,
				"user_id", authResponse.User.ID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Registration failed. Please contact support."})
		return
	}
	setRefreshTokenCookie(c, refreshToken, h.config.RefreshTokenExpirationDays, h.config.SecureCookies)

	// Send verification email asynchronously so it does not delay the response.
	go func() {
		asyncCtx := observability.WithUserID(observability.WithRequestID(context.Background(), observability.RequestIDFromContext(ctx)), authResponse.User.ID)
		if err := h.emailVerificationService.CreateAndSendVerification(
			asyncCtx,
			authResponse.User.ID,
			authResponse.User.Email,
			authResponse.User.FirstName,
		); err != nil {
			slog.ErrorContext(asyncCtx, "Failed to send verification email after registration",
				observability.AppendContextFields(asyncCtx,
					"user_id", authResponse.User.ID,
					"error", err,
				)...,
			)
		}
	}()

	slog.InfoContext(ctx, "Registration completed",
		observability.AppendContextFields(ctx, "user_id", authResponse.User.ID)...,
	)

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"user": authResponse.User,
		},
	})
}

func (h *AuthHandler) Login(c *gin.Context) {
	ctx := c.Request.Context()
	slog.InfoContext(ctx, "Login request received")

	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.WarnContext(ctx, "Invalid login request",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid login data"})
		return
	}

	authResponse, err := h.authService.Login(ctx, req)
	if err != nil {
		logFn := slog.ErrorContext
		if err.Error() == "invalid credentials" {
			logFn = slog.WarnContext
		}
		logFn(ctx, "Login failed",
			observability.AppendContextFields(ctx, "error", err)...,
		)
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
		slog.ErrorContext(ctx, "Failed to generate refresh token during login",
			observability.AppendContextFields(ctx,
				"user_id", authResponse.User.ID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Registration failed. Please contact support."})
		return
	}
	_, err = h.authService.CreateRefreshToken(ctx, authResponse.User.ID, refreshToken,
		time.Now().Add(time.Duration(h.config.RefreshTokenExpirationDays)*24*time.Hour))
	if err != nil {
		slog.ErrorContext(ctx, "Failed to persist refresh token during login",
			observability.AppendContextFields(ctx,
				"user_id", authResponse.User.ID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Registration failed. Please contact support."})
		return
	}
	setRefreshTokenCookie(c, refreshToken, h.config.RefreshTokenExpirationDays, h.config.SecureCookies)

	slog.InfoContext(ctx, "Login completed",
		observability.AppendContextFields(ctx, "user_id", authResponse.User.ID)...,
	)

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"user": authResponse.User,
		},
	})
}

func (h *AuthHandler) VerifyToken(c *gin.Context) {
	ctx := c.Request.Context()
	token, err := c.Cookie("auth_token")
	if err != nil {
		slog.WarnContext(ctx, "Token verification failed: auth cookie missing",
			observability.AppendContextFields(ctx)...,
		)
		c.JSON(http.StatusUnauthorized, gin.H{"error": "No token provided"})
		return
	}

	user, err := h.authService.VerifyToken(ctx, token)
	if err != nil {
		slog.WarnContext(ctx, "Token verification failed",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	slog.InfoContext(ctx, "Token verification succeeded",
		observability.AppendContextFields(ctx, "user_id", user.ID)...,
	)

	c.JSON(http.StatusOK, gin.H{"data": user})
}

func (h *AuthHandler) Logout(c *gin.Context) {
	requestStart := time.Now()
	ctx := c.Request.Context()
	slog.InfoContext(ctx, "Logout request started",
		observability.AppendContextFields(ctx, "client_ip", c.ClientIP())...,
	)

	clearAuthCookies(c, h.config.SecureCookies)
	refreshToken, err := c.Cookie("refresh_token")
	if err != nil {
		slog.WarnContext(ctx, "Logout request missing refresh token",
			observability.AppendContextFields(ctx,
				"error", err,
				"request_duration", time.Since(requestStart),
			)...,
		) // Still clear auth cookies and return success to prevent token fishing
		c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Logged out successfully"}})
		return
	}

	lookupStart := time.Now()
	slog.InfoContext(ctx, "Looking up refresh token during logout",
		observability.AppendContextFields(ctx, "request_duration", time.Since(requestStart))...,
	)
	existingRefreshToken, err := h.authService.GetRefreshToken(ctx, refreshToken)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			slog.WarnContext(ctx, "Refresh token not found during logout",
				observability.AppendContextFields(ctx,
					"lookup_duration", time.Since(lookupStart),
					"request_duration", time.Since(requestStart),
				)...,
			)
			c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Logged out successfully"}})
		} else {
			slog.ErrorContext(ctx, "Failed to verify refresh token during logout",
				observability.AppendContextFields(ctx,
					"error", err,
					"lookup_duration", time.Since(lookupStart),
					"request_duration", time.Since(requestStart),
					"ctx_err", ctx.Err(),
				)...,
			)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to logout"})
		}
		return
	}
	slog.InfoContext(ctx, "Refresh token lookup completed during logout",
		observability.AppendContextFields(ctx,
			"refresh_token_id", existingRefreshToken.ID,
			"user_id", existingRefreshToken.UserID,
			"lookup_duration", time.Since(lookupStart),
			"request_duration", time.Since(requestStart),
		)...,
	)

	invalidateStart := time.Now()
	slog.InfoContext(ctx, "Invalidating refresh token family during logout",
		observability.AppendContextFields(ctx,
			"refresh_token_id", existingRefreshToken.ID,
			"user_id", existingRefreshToken.UserID,
			"request_duration", time.Since(requestStart),
		)...,
	)
	if err := h.authService.InvalidateRefreshTokenFamily(ctx, existingRefreshToken.ID); err != nil {
		slog.ErrorContext(ctx, "Failed to invalidate refresh token family during logout",
			observability.AppendContextFields(ctx,
				"error", err,
				"refresh_token_id", existingRefreshToken.ID,
				"user_id", existingRefreshToken.UserID,
				"invalidate_duration", time.Since(invalidateStart),
				"request_duration", time.Since(requestStart),
				"ctx_err", ctx.Err(),
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to logout"})
		return
	}
	slog.InfoContext(ctx, "Logout request completed",
		observability.AppendContextFields(ctx,
			"refresh_token_id", existingRefreshToken.ID,
			"user_id", existingRefreshToken.UserID,
			"invalidate_duration", time.Since(invalidateStart),
			"request_duration", time.Since(requestStart),
		)...,
	)
	c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Logged out successfully"}})
}

func (h *AuthHandler) RequestPasswordReset(c *gin.Context) {
	ctx := c.Request.Context()
	slog.InfoContext(ctx, "Password reset request received")

	var req models.RequestPasswordResetRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.WarnContext(ctx, "Invalid password reset request",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	_, err := h.authService.RequestPasswordReset(ctx, req.Email)
	if err != nil {
		slog.ErrorContext(ctx, "Password reset request failed",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	slog.InfoContext(ctx, "Password reset request processed")

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"message": "If the email exists, a reset link has been sent",
		},
	})
}

func (h *AuthHandler) ResetPassword(c *gin.Context) {
	ctx := c.Request.Context()
	slog.InfoContext(ctx, "Password reset confirmation received")

	var req models.ResetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.WarnContext(ctx, "Invalid password reset confirmation request",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	if err := h.authService.ResetPassword(ctx, req.Token, req.Password); err != nil {
		logFn := slog.ErrorContext
		status := http.StatusInternalServerError
		var badRequestErr service.BadRequestError
		if errors.As(err, &badRequestErr) {
			status = http.StatusBadRequest
			logFn = slog.WarnContext
		}
		logFn(ctx, "Password reset failed",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(status, gin.H{"error": err.Error()})
		return
	}

	slog.InfoContext(ctx, "Password reset completed")

	c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Password reset successfully"}})
}

// VerifyEmail handles POST /api/auth/verify-email.
// It is intentionally unauthenticated — the user may not have an active session
// when they click the link in the email.
func (h *AuthHandler) VerifyEmail(c *gin.Context) {
	ctx := c.Request.Context()
	slog.InfoContext(ctx, "Email verification request received")

	var req models.VerifyEmailRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.WarnContext(ctx, "Invalid email verification request",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": "token is required"})
		return
	}

	if err := h.emailVerificationService.VerifyEmail(ctx, req.Token); err != nil {
		slog.WarnContext(ctx, "Email verification failed",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		status := http.StatusBadRequest
		c.JSON(status, gin.H{"error": err.Error()})
		return
	}

	slog.InfoContext(ctx, "Email verification completed")

	c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Email verified successfully"}})
}

func (h *AuthHandler) ResendVerification(c *gin.Context) {
	ctx := c.Request.Context()
	slog.InfoContext(ctx, "Resend verification request received")

	var req models.ResendVerificationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.WarnContext(ctx, "Invalid resend verification request",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid resend verification request"})
		return
	}

	callerIDVal, exists := c.Get("userID")
	if !exists {
		slog.WarnContext(ctx, "Resend verification rejected: missing authenticated user")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Authentication required"})
		return
	}

	callerID, ok := callerIDVal.(int64)
	if !ok {
		slog.ErrorContext(ctx, "Resend verification failed: invalid authenticated user ID type")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID in token"})
		return
	}

	roleVal, exists := c.Get("userRole")
	if !exists {
		slog.WarnContext(ctx, "Resend verification rejected: missing authenticated role",
			observability.AppendContextFields(ctx, "user_id", callerID)...,
		)
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Authentication required"})
		return
	}

	role, ok := roleVal.(string)
	if !ok {
		slog.ErrorContext(ctx, "Resend verification failed: invalid authenticated role type",
			observability.AppendContextFields(ctx, "user_id", callerID)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user role in token"})
		return
	}

	if role != "admin" && callerID != req.UserID {
		slog.WarnContext(ctx, "Resend verification forbidden for caller",
			observability.AppendContextFields(ctx,
				"user_id", callerID,
				"target_user_id", req.UserID,
				"role", role,
			)...,
		)
		c.JSON(http.StatusForbidden, gin.H{"error": "User access required"})
		return
	}

	user, err := h.userService.GetUserByID(ctx, req.UserID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			slog.WarnContext(ctx, "Resend verification target user not found",
				observability.AppendContextFields(ctx, "target_user_id", req.UserID)...,
			)
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		} else {
			slog.ErrorContext(ctx, "Failed to fetch user for resend verification",
				observability.AppendContextFields(ctx,
					"target_user_id", req.UserID,
					"error", err,
				)...,
			)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to resend verification email"})
		}
		return
	}

	if user.Email != req.Email {
		slog.WarnContext(ctx, "Resend verification rejected: email mismatch",
			observability.AppendContextFields(ctx, "target_user_id", req.UserID)...,
		)
		c.JSON(http.StatusForbidden, gin.H{"error": "Email does not match authenticated user"})
		return
	}

	if user.EmailVerified {
		slog.InfoContext(ctx, "Resend verification skipped: email already verified",
			observability.AppendContextFields(ctx, "target_user_id", user.ID)...,
		)
		c.JSON(http.StatusConflict, gin.H{"error": "Email is already verified"})
		return
	}

	if err := h.emailVerificationService.ResendVerification(ctx, user.ID, user.Email, user.FirstName); err != nil {
		if errors.Is(err, service.ErrVerificationResendTooSoon) {
			slog.WarnContext(ctx, "Resend verification throttled",
				observability.AppendContextFields(ctx, "target_user_id", user.ID)...,
			)
			c.JSON(http.StatusTooManyRequests, gin.H{"error": err.Error()})
			return
		}
		slog.ErrorContext(ctx, "Failed to resend verification email",
			observability.AppendContextFields(ctx,
				"target_user_id", user.ID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to resend verification email"})
		return
	}

	slog.InfoContext(ctx, "Verification email resent",
		observability.AppendContextFields(ctx, "target_user_id", user.ID)...,
	)

	c.JSON(http.StatusOK, gin.H{"data": gin.H{"message": "Verification email sent"}})
}

func (h *AuthHandler) RefreshAccessToken(c *gin.Context) {
	ctx := c.Request.Context()
	slog.InfoContext(ctx, "Refresh token request received")

	refreshToken, err := c.Cookie("refresh_token")
	if err != nil {
		slog.WarnContext(ctx, "Refresh token request missing cookie",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Access Denied"})
		return
	}

	existingRefreshToken, err := h.authService.GetRefreshToken(ctx, refreshToken)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			slog.WarnContext(ctx, "Refresh token not found")
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Access Denied"})
		} else {
			slog.ErrorContext(ctx, "Failed to verify refresh token",
				observability.AppendContextFields(ctx, "error", err)...,
			)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refresh token"})
		}
		return
	}
	// verify the refresh token is not expired and valid
	if existingRefreshToken.ExpiresAt.Before(time.Now()) || !existingRefreshToken.Valid {
		slog.WarnContext(ctx, "Attempted to use invalid refresh token",
			observability.AppendContextFields(ctx,
				"refresh_token_id", existingRefreshToken.ID,
				"user_id", existingRefreshToken.UserID,
			)...,
		)
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Access Denied"})

		if err := h.authService.InvalidateRefreshTokenFamily(ctx, existingRefreshToken.ID); err != nil {
			slog.ErrorContext(ctx, "Failed to invalidate refresh token family after invalid refresh token use",
				observability.AppendContextFields(ctx,
					"refresh_token_id", existingRefreshToken.ID,
					"user_id", existingRefreshToken.UserID,
					"error", err,
				)...,
			)
		}
		return
	}

	// refresh token is valid and not expired, generate a new refresh token and invalidate the old refresh token in the database
	newRefreshToken, err := generateRefreshToken()
	if err != nil {
		slog.ErrorContext(ctx, "Failed to generate new refresh token",
			observability.AppendContextFields(ctx,
				"refresh_token_id", existingRefreshToken.ID,
				"user_id", existingRefreshToken.UserID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refresh token"})
		return
	}
	expiry := time.Now().Add(time.Duration(h.config.RefreshTokenExpirationDays) * 24 * time.Hour)
	if _, err := h.authService.CreateNextRefreshToken(ctx, existingRefreshToken.UserID, newRefreshToken,
		expiry, existingRefreshToken.ID); err != nil {
		slog.ErrorContext(ctx, "Failed to persist next refresh token",
			observability.AppendContextFields(ctx,
				"refresh_token_id", existingRefreshToken.ID,
				"user_id", existingRefreshToken.UserID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refresh token"})
		return
	}

	user, err := h.userService.GetUserByID(ctx, existingRefreshToken.UserID)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to fetch user during token refresh",
			observability.AppendContextFields(ctx,
				"user_id", existingRefreshToken.UserID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refresh token"})
		return
	}

	// generate a new JWT access token for the user
	authResponse, err := h.authService.GenerateAccessToken(ctx, user)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to generate new access token",
			observability.AppendContextFields(ctx,
				"user_id", existingRefreshToken.UserID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to refresh token"})
		return
	}

	setAuthCookie(c, authResponse.Token, h.config.JWTExpirationMinutes, h.config.SecureCookies)
	setRefreshTokenCookie(c, newRefreshToken, h.config.RefreshTokenExpirationDays, h.config.SecureCookies)

	slog.InfoContext(ctx, "Access token refreshed",
		observability.AppendContextFields(ctx,
			"user_id", existingRefreshToken.UserID,
			"refresh_token_id", existingRefreshToken.ID,
		)...,
	)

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
	ctx := c.Request.Context()
	slog.InfoContext(ctx, "Google OAuth redirect requested")

	state, err := generateOAuthState()
	if err != nil {
		slog.ErrorContext(ctx, "Failed to generate OAuth state",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to initiate login"})
		return
	}

	// Store state in a short-lived cookie for CSRF protection.
	// Secure flag mirrors the global config: false for local HTTP dev, true in production.
	c.SetCookie("oauth_state", state, 300, "/", "", h.config.SecureCookies, true)

	url := h.googleOAuthConfig().AuthCodeURL(state, oauth2.AccessTypeOnline)
	slog.InfoContext(ctx, "Redirecting to Google OAuth provider")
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
	ctx := c.Request.Context()
	slog.InfoContext(ctx, "Google OAuth callback received")

	// Validate CSRF state.
	cookieState, err := c.Cookie("oauth_state")
	if err != nil || cookieState != c.Query("state") {
		slog.WarnContext(ctx, "Google OAuth callback rejected: invalid state",
			observability.AppendContextFields(ctx, "has_cookie_state", err == nil)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid OAuth state"})
		return
	}
	// Clear the state cookie immediately.
	c.SetCookie("oauth_state", "", -1, "/", "", h.config.SecureCookies, true)

	code := c.Query("code")
	if code == "" {
		slog.WarnContext(ctx, "Google OAuth callback missing authorization code")
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing authorization code"})
		return
	}

	oauthCfg := h.googleOAuthConfig()
	googleToken, err := oauthCfg.Exchange(ctx, code)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to exchange Google OAuth code",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to exchange authorization code"})
		return
	}

	// Fetch user info from Google.
	resp, err := oauthCfg.Client(ctx, googleToken).Get("https://www.googleapis.com/oauth2/v3/userinfo")
	if err != nil {
		slog.ErrorContext(ctx, "Failed to fetch Google user info",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch user info"})
		return
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to read Google user info response",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to read user info"})
		return
	}

	var info googleUserInfo
	if err := json.Unmarshal(body, &info); err != nil {
		slog.ErrorContext(ctx, "Failed to parse Google user info",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to parse user info"})
		return
	}

	if info.Sub == "" || info.Email == "" {
		slog.ErrorContext(ctx, "Google user info missing required fields",
			observability.AppendContextFields(ctx,
				"has_google_sub", info.Sub != "",
				"has_email", info.Email != "",
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "incomplete user info from Google"})
		return
	}

	authResponse, err := h.authService.GoogleLogin(ctx, info.Sub, info.Email, info.GivenName, info.FamilyName, info.EmailVerified)
	if err != nil {
		slog.ErrorContext(ctx, "Google login failed",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "authentication failed"})
		return
	}

	setAuthCookie(c, authResponse.Token, h.config.JWTExpirationMinutes, h.config.SecureCookies)
	refreshToken, err := generateRefreshToken()
	if err != nil {
		slog.ErrorContext(ctx, "Failed to generate refresh token for Google login",
			observability.AppendContextFields(ctx,
				"user_id", authResponse.User.ID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "registration failed"})
		return
	}
	_, err = h.authService.CreateRefreshToken(ctx, authResponse.User.ID, refreshToken,
		time.Now().Add(time.Duration(h.config.RefreshTokenExpirationDays)*24*time.Hour))
	if err != nil {
		slog.ErrorContext(ctx, "Failed to persist refresh token for Google login",
			observability.AppendContextFields(ctx,
				"user_id", authResponse.User.ID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "registration failed"})
		return
	}
	setRefreshTokenCookie(c, refreshToken, h.config.RefreshTokenExpirationDays, h.config.SecureCookies)

	slog.InfoContext(ctx, "Google login completed",
		observability.AppendContextFields(ctx, "user_id", authResponse.User.ID)...,
	)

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
