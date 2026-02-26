// Package router provides the SetupRouter function, which creates the gin.Engine,
// adds the middleware, sets up the routes, and provides the gin.Engine
package router

import (
	"net/http"

	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/handlers"
	"github.com/gbart/fcabl-api/internal/middleware"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func SetupRouter(services *service.Container, cfg *config.Config, jwtService auth.JWTService) *gin.Engine {
	r := gin.Default()

	r.Use(cors.New(cors.Config{
		AllowOrigins: []string{
			"http://localhost:5173",
			"http://192.168.1.130:5173",
			"http://192.168.1.21:5173",
			"http://192.168.1.137:5173"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept"},
		AllowCredentials: true,
		MaxAge:           12 * 3600,
	}))

	userH := handlers.NewUserHandler(services.User)
	gameH := handlers.NewGameHandler(services.Game)
	teamH := handlers.NewTeamHandler(services.Team)
	gameDetailsH := handlers.NewGameDetailHandler(services.GameDetail)
	playerH := handlers.NewPlayerHandler(services.Player)
	paymentH := handlers.NewPaymentHandler(services.Payment)
	authH := handlers.NewAuthHandler(services.Auth, services.User, cfg)

	// --------------------------------------------------------------------------------------------
	// -------------------------------- Public Routes ---------------------------------------------
	// --------------------------------------------------------------------------------------------
	public := r.Group("/api")
	public.GET("/ping", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"message": "Service is up and running!",
		})
	})

	publicPlayer := public.Group("/player")
	{
		publicPlayer.GET("/", playerH.ListPlayers)
	}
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
		publicAuth.POST("/register", authH.Register)
		publicAuth.POST("/login", authH.Login)
		publicAuth.POST("/verify", authH.VerifyToken)
		publicAuth.POST("/logout", authH.Logout)
		publicAuth.POST("/refresh", authH.RefreshAccessToken)
		publicAuth.POST("/password-reset/request", authH.RequestPasswordReset)
		publicAuth.POST("/password-reset/confirm", authH.ResetPassword)
		publicAuth.GET("/google", authH.GoogleOAuthRedirect)
		publicAuth.GET("/google/callback", authH.GoogleOAuthCallback)
	}

	// --------------------------------------------------------------------------------------------
	// -------------------------------- Protected Routes ---------------------------------------------
	// --------------------------------------------------------------------------------------------
	protected := r.Group("/api")
	protected.Use(middleware.AuthMiddleware(jwtService))

	protectedUserGroup := protected.Group("/user")
	{
		protectedUserGroup.GET("/:id", userH.GetUser)
		protectedUserGroup.GET("/:id/player", userH.GetUserPlayerProfile)
	}
	authorizedUserGroup := protected.Group("/user")
	authorizedUserGroup.Use(middleware.UserMiddleware())
	{
		authorizedUserGroup.POST("", userH.CreateUser)
		authorizedUserGroup.PUT("/:id", userH.UpdateUser)
		authorizedUserGroup.PATCH("/:id", userH.PartialUpdateUser)
	}

	protectedPlayer := protected.Group("/player")
	{
		protectedPlayer.POST("", playerH.CreatePlayer)    // need to verify that userId in request matches JWT or
		protectedPlayer.PUT("/:id", playerH.UpdatePlayer) // user is an admin
		protectedPlayer.DELETE("/:id", playerH.DeletePlayer)
	}

	protectedTeam := protected.Group("/team")
	{
		protectedTeam.POST("", teamH.CreateTeam)
		protectedTeam.PATCH("/:id", teamH.PartialUpdateTeam)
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
	}

	adminPlayer := admin.Group("/player")
	{
		adminPlayer.GET("/:id", playerH.GetPlayer)
		adminPlayer.PATCH("/:id/team", playerH.UpdatePlayerTeam)
		adminPlayer.PATCH("/:id/registration-fee", playerH.UpdatePlayerRegistrationStatus)
	}

	adminGameGroup := admin.Group("/game")
	{
		adminGameGroup.POST("", gameH.CreateGame)
		adminGameGroup.PUT("/:id", gameH.UpdateGame)
		adminGameGroup.PATCH("/:id", gameH.PartialUpdateGame)
		adminGameGroup.DELETE("/:id", gameH.DeleteGame)
	}

	adminTeam := admin.Group("/team")
	{
		adminTeam.DELETE("/:id", teamH.DeleteTeam)
		adminTeam.PUT("/:id", teamH.UpdateTeam)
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
