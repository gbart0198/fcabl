package service

import (
	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/repository"
)

type Container struct {
	User              UserService
	Game              GameService
	Team              TeamService
	GameDetail        GameDetailService
	Payment           PaymentService
	Auth              AuthService
	Email             EmailService
	EmailVerification EmailVerificationService
}

func NewContainer(repo *repository.Queries, cfg *config.Config, jwtService auth.JWTService) *Container {
	passwordService := auth.NewPasswordService()
	userRepo := repository.NewUserRepository(repo)
	gameDetailsRepo := repository.NewGameDetailRepository(repo)
	refreshTokenRepo := repository.NewRefreshTokenRepository(repo)
	passwordResetRepo := repository.NewPasswordResetRepository(repo)
	emailSvc := NewResendEmailService(cfg)
	emailVerificationRepo := repository.NewEmailVerificationRepository(repo)
	return &Container{
		User:              NewUserService(userRepo, passwordService, cfg),
		Game:              NewGameService(repository.NewGameRepository(repo)),
		Team:              NewTeamService(repository.NewTeamRepository(repo), gameDetailsRepo),
		GameDetail:        NewGameDetailService(gameDetailsRepo),
		Payment:           NewPaymentService(repository.NewPaymentRepository(repo), userRepo, emailSvc, cfg),
		Auth:              NewAuthServiceWithPasswordReset(userRepo, refreshTokenRepo, passwordResetRepo, passwordService, jwtService, emailSvc, cfg.FrontendURL, cfg.ResetTokenExpirationMin, cfg.PlayerFee),
		Email:             emailSvc,
		EmailVerification: NewEmailVerificationService(emailVerificationRepo, emailSvc, cfg.FrontendURL),
	}
}
