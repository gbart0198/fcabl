package config

import (
	"fmt"
	"log/slog"
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

type Config struct {
	DatabaseURL                string
	JWTSecret                  string
	JWTExpirationMinutes       int
	RefreshTokenExpirationDays int
	FrontendURL                string
	ResetTokenExpirationMin    int
	Port                       string
	GoogleClientID             string
	GoogleClientSecret         string
	GoogleRedirectURL          string
	SecureCookies              bool
	EmailApiKey                string
	SupportEmail               string
	StripeSecretKey            string
	StripeWebhookSecret        string
	StripeCheckoutSuccessURL   string
	StripeCheckoutCancelURL    string
	StripeCurrency             string
	PlayerFee                  int
	LogLevel                   string
	LogFormat                  string
	SentryDSN                  string
	SentryEnvironment          string
	SentryRelease              string
	SentryTracesSampleRate     float64
	// SecureCookies controls the Secure flag on all cookies.
	// Set SECURE_COOKIES=true in production (HTTPS). Leave unset for local HTTP development.
}

func Load() (*Config, error) {
	err := godotenv.Load()
	if err != nil {
		slog.Info("No .env file loaded; using process environment", "error", err)
	}
	jwtExpMinutes, err := strconv.Atoi(getEnv("JWT_EXPIRATION_MINUTES", "15"))
	if err != nil {
		return nil, fmt.Errorf("invalid JWT_EXPIRATION_MINUTES: %v", err)
	}

	refreshTokenExpDays, err := strconv.Atoi(getEnv("REFRESH_TOKEN_EXPIRATION_DAYS", "7"))
	if err != nil {
		return nil, fmt.Errorf("invalid REFRESH_TOKEN_EXPIRATION_DAYS: %v", err)
	}

	resetTokenExpMin, err := strconv.Atoi(getEnv("RESET_TOKEN_EXPIRATION_MINUTES", "60"))
	if err != nil {
		return nil, fmt.Errorf("invalid RESET_TOKEN_EXPIRATION_MINUTES: %v", err)
	}

	playerFee, err := strconv.Atoi(getEnv("FEE_REMAINDER", "10000"))
	if err != nil {
		return nil, fmt.Errorf("invalid FEE_REMAINDER: %v", err)
	}

	sentryTracesSampleRate, err := strconv.ParseFloat(getEnv("SENTRY_TRACES_SAMPLE_RATE", "0.2"), 64)
	if err != nil || sentryTracesSampleRate < 0 || sentryTracesSampleRate > 1 {
		return nil, fmt.Errorf("invalid SENTRY_TRACES_SAMPLE_RATE: must be a number between 0 and 1")
	}

	return &Config{
		DatabaseURL:                getEnv("DATABASE_URL", ""),
		JWTSecret:                  getEnv("JWT_SECRET", ""),
		JWTExpirationMinutes:       jwtExpMinutes,
		RefreshTokenExpirationDays: refreshTokenExpDays,
		FrontendURL:                getEnv("FRONTEND_URL", "http://localhost:5173"),
		ResetTokenExpirationMin:    resetTokenExpMin,
		Port:                       getEnv("PORT", "8080"),
		GoogleClientID:             getEnv("GOOGLE_CLIENT_ID", ""),
		GoogleClientSecret:         getEnv("GOOGLE_CLIENT_SECRET", ""),
		GoogleRedirectURL:          getEnv("GOOGLE_REDIRECT_URL", "http://localhost:8080/api/auth/google/callback"),
		SecureCookies:              getEnv("SECURE_COOKIES", "false") == "true",
		EmailApiKey:                getEnv("EMAIL_API_KEY", ""),
		SupportEmail:               getEnv("SUPPORT_EMAIL", "support@fcabl.com"),
		StripeSecretKey:            getEnv("STRIPE_SECRET_KEY", ""),
		StripeWebhookSecret:        getEnv("STRIPE_WEBHOOK_SECRET", ""),
		StripeCheckoutSuccessURL:   getEnv("STRIPE_CHECKOUT_SUCCESS_URL", getEnv("FRONTEND_URL", "http://localhost:5173")+"/payment/success"),
		StripeCheckoutCancelURL:    getEnv("STRIPE_CHECKOUT_CANCEL_URL", getEnv("FRONTEND_URL", "http://localhost:5173")+"/payment/cancel"),
		StripeCurrency:             getEnv("STRIPE_CURRENCY", "usd"),
		PlayerFee:                  playerFee,
		LogLevel:                   getEnv("LOG_LEVEL", "info"),
		LogFormat:                  getEnv("LOG_FORMAT", "json"),
		SentryDSN:                  getEnv("SENTRY_DSN", ""),
		SentryEnvironment:          getEnv("SENTRY_ENVIRONMENT", getEnv("APP_ENV", "development")),
		SentryRelease:              getEnv("SENTRY_RELEASE", ""),
		SentryTracesSampleRate:     sentryTracesSampleRate,
	}, nil
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
