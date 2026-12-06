// Package router provides the SetupRouter function, which creates the gin.Engine,
// adds the middleware, sets up the routes, and provides the gin.Engine
package router

import (
	"net/http"
	"time"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/handlers"
	"github.com/gbart/fcabl-api/internal/middleware"
	"github.com/gbart/fcabl-api/internal/service"
	sentrygin "github.com/getsentry/sentry-go/gin"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"golang.org/x/time/rate"
)

func SetupRouter(services *service.Container, cfg *config.Config, jwtService auth.JWTService, sentryEnabled bool) *gin.Engine {
	r := gin.New()
	r.TrustedPlatform = gin.PlatformCloudflare
	// RequestContextMiddleware runs first so the recovery middleware can tag
	// panics with the request ID and the completion log records the 500.
	r.Use(middleware.RequestContextMiddleware())
	r.Use(middleware.RecoveryMiddleware())
	if sentryEnabled {
		// Runs inside RecoveryMiddleware: it starts the request transaction,
		// reports panics to Sentry, then re-panics so RecoveryMiddleware still
		// logs the panic and writes the 500 response.
		r.Use(sentrygin.New(sentrygin.Options{Repanic: true}))
		r.Use(middleware.SentryScopeMiddleware())
	}

	// sentry-trace and baggage carry the frontend's trace into the API.
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{cfg.FrontendURL},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "sentry-trace", "baggage"},
		AllowCredentials: true,
		MaxAge:           12 * 3600,
	}))

	userH := handlers.NewUserHandler(services.User)
	gameH := handlers.NewGameHandler(services.Game)
	teamH := handlers.NewTeamHandler(services.Team)
	gameDetailsH := handlers.NewGameDetailHandler(services.GameDetail)
	paymentH := handlers.NewPaymentHandler(services.Payment)
	authH := handlers.NewAuthHandler(services.Auth, services.User, services.EmailVerification, cfg)
	loginLimiter := middleware.NewIpRateLimiter("login", rate.Every(time.Minute/5), 5)
	registerLimiter := middleware.NewIpRateLimiter("register", rate.Every(time.Minute/3), 3)
	passwordResetLimiter := middleware.NewIpRateLimiter("password-reset", rate.Every(time.Minute/3), 3)
	resendVerificationLimiter := middleware.NewIpRateLimiter("resend-verification", rate.Every(time.Minute/3), 3)
	stripeWebhookLimiter := middleware.NewIpRateLimiter("stripe-webhook", rate.Every(time.Second), 10)

	// --------------------------------------------------------------------------------------------
	// -------------------------------- Public Routes ---------------------------------------------
	// --------------------------------------------------------------------------------------------
	public := r.Group("/api")
	public.GET("/ping", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"message": "Service is up and running!",
		})
	})

	publicGame := public.Group("/game")
	{
		publicGame.GET("", gameH.ListGames)
		publicGame.GET("/:id", gameH.GetGame)
	}
	publicTeam := public.Group("/team")
	{
		publicTeam.GET("", teamH.ListTeams)
		publicTeam.GET("/:id", teamH.GetTeam)
		publicTeam.GET("/:id/schedule", teamH.GetTeamSchedule)
		publicTeam.GET("/:id/roster", teamH.GetTeamRoster)
		publicTeam.GET("/:id/stats", teamH.GetTeamStats)
	}
	publicGameDetails := public.Group("/game-detail")
	{
		publicGameDetails.GET("", gameDetailsH.ListGameDetails)
	}
	publicAuth := public.Group("/auth")
	{
		publicAuth.POST("/register", middleware.RateLimitMiddleware(registerLimiter), authH.Register)
		publicAuth.POST("/login", middleware.RateLimitMiddleware(loginLimiter), authH.Login)
		publicAuth.POST("/verify", authH.VerifyToken)
		publicAuth.POST("/verify-email", authH.VerifyEmail)
		publicAuth.POST("/logout", authH.Logout)
		publicAuth.POST("/refresh", authH.RefreshAccessToken)
		publicAuth.POST("/password-reset/request", middleware.RateLimitMiddleware(passwordResetLimiter), authH.RequestPasswordReset)
		publicAuth.POST("/password-reset/confirm", authH.ResetPassword)
		publicAuth.GET("/google", authH.GoogleOAuthRedirect)
		publicAuth.GET("/google/callback", authH.GoogleOAuthCallback)
	}
	publicPayment := public.Group("/payment")
	{
		publicPayment.POST("/webhook/stripe", middleware.RateLimitMiddleware(stripeWebhookLimiter), paymentH.StripeWebhook)
	}

	// --------------------------------------------------------------------------------------------
	// -------------------------------- Protected Routes ---------------------------------------------
	// --------------------------------------------------------------------------------------------
	protected := r.Group("/api")
	protected.Use(middleware.AuthMiddleware(jwtService))
	protected.POST("/auth/resend-verification", middleware.RateLimitMiddleware(resendVerificationLimiter), authH.ResendVerification)
	protected.POST("/payment/checkout-session", paymentH.CreateCheckoutSession)

	authorizedUserGroup := protected.Group("/user")
	authorizedUserGroup.Use(middleware.UserMiddleware())
	{
		authorizedUserGroup.PATCH("/:id", userH.PartialUpdateUser)
		authorizedUserGroup.GET("/:id", userH.GetUser)
	}

	protectedTeam := protected.Group("/team")
	{
		protectedTeam.POST("", teamH.CreateTeam)
	}

	// --------------------------------------------------------------------------------------------
	// -------------------------------- Admin Routes ---------------------------------------------
	// --------------------------------------------------------------------------------------------
	admin := protected.Group("")
	admin.Use(middleware.AdminMiddleware())

	adminUserGroup := admin.Group("/user")
	{
		adminUserGroup.GET("", userH.ListUsers)
		adminUserGroup.DELETE("/:id", userH.DeleteUser)
		adminUserGroup.PUT("/:id", userH.UpdateUser) // only allow full update for admin
		adminUserGroup.POST("", userH.CreateUser)
	}

	adminGameGroup := admin.Group("/game")
	{
		adminGameGroup.POST("", gameH.CreateGame)
		adminGameGroup.PUT("/:id", gameH.UpdateGame)
		adminGameGroup.PATCH("/:id", gameH.PartialUpdateGame)
		adminGameGroup.DELETE("/:id", gameH.DeleteGame)
		adminGameGroup.POST("/backup", gameH.BackupGames)
		adminGameGroup.POST("/reset", gameH.BackupAndDeleteGames)
		adminGameGroup.POST("/bulk", gameH.CreateBulkGames)
		adminGameGroup.DELETE("/all", gameH.DeleteAllGames)
	}

	adminTeam := admin.Group("/team")
	{
		adminTeam.DELETE("/:id", teamH.DeleteTeam)
		adminTeam.PUT("/:id", teamH.UpdateTeam)
		adminTeam.PATCH("/:id", teamH.PartialUpdateTeam)
	}

	adminPayment := admin.Group("/payment")
	{
		adminPayment.GET("", paymentH.ListPayments)
		adminPayment.POST("", paymentH.CreatePayment)
		adminPayment.PUT("/:id", paymentH.UpdatePaymentStatus)
		adminPayment.DELETE("/:id", paymentH.DeletePayment)
	}

	adminGameDetailsGroup := admin.Group("/game-detail")
	{
		adminGameDetailsGroup.POST("", gameDetailsH.CreateGameDetail)
		adminGameDetailsGroup.PATCH("/:id", gameDetailsH.UpdateGameDetailsScore)
		adminGameDetailsGroup.DELETE("/:id", gameDetailsH.DeleteGameDetailByID)
		adminGameDetailsGroup.DELETE("", gameDetailsH.DeleteGameDetails)
	}
	return r
}
