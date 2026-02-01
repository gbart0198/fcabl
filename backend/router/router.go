// Package router provides the SetupRouter function, which creates the gin.Engine,
// adds the middleware, sets up the routes, and provides the gin.Engine
package router

import (
	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/handlers"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func SetupRouter(services *service.Container, cfg *config.Config, jwtService auth.JWTService) *gin.Engine {
	r := gin.Default()

	// CORS configuration for HTTP-only cookies
	r.Use(cors.New(cors.Config{
		AllowOrigins: []string{
			"http://localhost:5173",
			"http://192.168.1.130:5173",
			"http://192.168.1.21:5173",
			"http://192.168.1.137:5173"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept"},
		AllowCredentials: true, // Required for cookies
		MaxAge:           12 * 3600,
	}))

	userH := handlers.NewUserHandler(services.User)
	gameH := handlers.NewGameHandler(services.Game)
	teamH := handlers.NewTeamHandler(services.Team)
	gameDetailsH := handlers.NewGameDetailHandler(services.GameDetail)
	playerH := handlers.NewPlayerHandler(services.Player)
	paymentH := handlers.NewPaymentHandler(services.Payment)
	authH := handlers.NewAuthHandler(services.Auth, cfg)

	public := r.Group("/api")

	public.GET("/users", userH.ListUsers)
	public.GET("/games", gameH.ListGames)
	public.GET("/teams", teamH.ListTeams)
	public.GET("/game-details", gameDetailsH.ListGameDetails)
	public.GET("/players", playerH.ListPlayers)
	public.GET("/payments", paymentH.ListPayments)

	publicPlayerGroup := public.Group("/player")
	{
		publicPlayerGroup.GET("/", playerH.ListPlayers)
	}
	publicUserGroup := public.Group("/user") // TODO: Update this to correct admin RCAB access after testing
	{
		publicUserGroup.GET("/:id", userH.GetUser)
		publicUserGroup.GET("/", userH.ListUsers)
		publicUserGroup.POST("/", userH.CreateUser)
		publicUserGroup.PUT("/:id", userH.UpdateUser)
		publicUserGroup.PATCH("/:id", userH.PartialUpdateUser)
		publicUserGroup.DELETE("/:id", userH.DeleteUser)

	}

	publicGameGroup := public.Group("/game") // TODO: Update this to correct admin RCAB access after testing
	{
		publicGameGroup.GET("/", gameH.ListGames)
		publicGameGroup.GET("/:id", gameH.GetGame)
		publicGameGroup.POST("/", gameH.CreateGame)
		publicGameGroup.PUT("/:id", gameH.UpdateGame)
		publicGameGroup.PATCH("/:id", gameH.PartialUpdateGame)
		publicGameGroup.DELETE("/:id", gameH.DeleteGame)
	}

	publicTeamGroup := public.Group("/team") // TODO: Update this to correct admin RCAB access after testing
	{
		publicTeamGroup.GET("/", teamH.ListTeams)
		publicTeamGroup.GET("/:id", teamH.GetTeam)
		publicTeamGroup.GET("/:id/schedule", teamH.ListTeamSchedule)
		publicTeamGroup.POST("/", teamH.CreateTeam)
		publicTeamGroup.PUT("/:id", teamH.UpdateTeam)
		publicTeamGroup.PATCH("/:id", teamH.PartialUpdateTeam)
		publicTeamGroup.DELETE("/:id", teamH.DeleteTeam)
	}

	publicPaymentGroup := public.Group("/payment")
	{
		publicPaymentGroup.GET("/", paymentH.ListPayments)
		publicPaymentGroup.POST("/", paymentH.CreatePayment)
		publicPaymentGroup.PUT("/:id", paymentH.UpdatePaymentStatus)
		publicPaymentGroup.DELETE("/:id", paymentH.DeletePayment)
	}

	authGroup := public.Group("/auth")
	{
		authGroup.POST("/register", authH.Register)
		authGroup.POST("/login", authH.Login)
		authGroup.POST("/verify", authH.VerifyToken)
		authGroup.POST("/logout", authH.Logout)
		authGroup.POST("/password-reset/request", authH.RequestPasswordReset)
		authGroup.POST("/password-reset/confirm", authH.ResetPassword)
	}

	// public.GET("/ping", func(c *gin.Context) {
	// 	c.JSON(http.StatusOK, gin.H{
	// 		"message": "pongerino",
	// 	})
	// })

	// authGroup := public.Group("/auth")
	// {
	// 	authGroup.POST("/register", h.Register)
	// 	authGroup.POST("/login", h.Login)
	// 	authGroup.POST("/verify", h.VerifyToken)
	// 	authGroup.POST("/logout", h.Logout)
	// 	authGroup.POST("/password-reset/request", h.RequestPasswordReset)
	// 	authGroup.POST("/password-reset/confirm", h.ResetPassword)
	// }

	// publicTeamGroup := public.Group("/team")
	// {
	// 	publicTeamGroup.GET("/", h.ListTeams)
	// 	publicTeamGroup.GET("/:id", h.GetTeam)
	// 	publicTeamGroup.GET("/:id/schedule", h.ListTeamSchedule)
	// 	publicTeamGroup.GET("/:id/games", h.ListGamesByTeam)
	// 	publicTeamGroup.GET("/:id/players", h.ListPlayersByTeam)
	// }

	// publicScheduleGroup := public.Group("/schedule")
	// {
	// 	publicScheduleGroup.GET("/", h.ListAllSchedules)
	// }

	// publicGameGroup := public.Group("/game")
	// {
	// 	publicGameGroup.GET("/:id", h.GetGame)
	// 	publicGameGroup.GET("/", h.ListGames)
	// }

	// protected := r.Group("/api")
	// protected.Use(middleware.AuthMiddleware(jwtService))
	// {
	// 	admin := protected.Group("")
	// 	admin.Use(middleware.AdminMiddleware())
	// 	{
	// 		adminUserGroup := admin.Group("/user")
	// 		{
	// 			adminUserGroup.GET("/:id", h.GetUser)
	// 			adminUserGroup.GET("/", h.GetUsers)
	// 			adminUserGroup.POST("/", h.CreateUser)
	// 			adminUserGroup.PATCH("/:id", h.PartialUpdateUser)
	// 			adminUserGroup.DELETE("/:id", h.DeleteUser)

	// 		}

	// 		adminTeamGroup := admin.Group("/team")
	// 		{
	// 			adminTeamGroup.POST("/", h.CreateTeam)
	// 			adminTeamGroup.PATCH("/:id", h.UpdateTeam)
	// 			adminTeamGroup.DELETE("/:id", h.DeleteTeam)
	// 		}

	// 		adminPlayerGroup := admin.Group("/player")
	// 		{
	// 			adminPlayerGroup.POST("/", h.CreatePlayer)
	// 			adminPlayerGroup.PATCH("/:id", h.UpdatePlayer)
	// 			adminPlayerGroup.DELETE("/:id", h.DeletePlayer)
	// 			adminPlayerGroup.GET("/:id/payment-summary", h.GetPlayerPaymentSummary)
	// 		}

	// 		adminGameGroup := admin.Group("/game")
	// 		{
	// 			adminGameGroup.POST("/", h.CreateGame)
	// 			adminGameGroup.PATCH("/:id", h.UpdateGame)
	// 			adminGameGroup.DELETE("/:id", h.DeleteGame)
	// 		}

	// 		adminPaymentGroup := admin.Group("/payment")
	// 		{
	// 			adminPaymentGroup.GET("/", h.ListPayments)
	// 			adminPaymentGroup.GET("/:id", h.GetPayment)
	// 			adminPaymentGroup.POST("/", h.CreatePayment)
	// 			adminPaymentGroup.PATCH("/:id", h.UpdatePayment)
	// 			adminPaymentGroup.DELETE("/:id", h.DeletePayment)
	// 		}
	// 	}
	// }

	return r
}
