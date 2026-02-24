package service

import (
	"github.com/gbart/fcabl-api/internal/auth"
	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/repository"
)

type Container struct {
	User       UserService
	Game       GameService
	Team       TeamService
	Player     PlayerService
	GameDetail GameDetailService
	Payment    PaymentService
	Auth       AuthService
}

func NewContainer(repo *repository.Queries, cfg *config.Config, jwtService auth.JWTService) *Container {
	passwordService := auth.NewPasswordService()
	userRepo := repository.NewUserRepository(repo)
	gameDetailsRepo := repository.NewGameDetailRepository(repo)
	refreshTokenRepo := repository.NewRefreshTokenRepository(repo)
	return &Container{
		User:       NewUserService(userRepo, passwordService),
		Game:       NewGameService(repository.NewGameRepository(repo)),
		Team:       NewTeamService(repository.NewTeamRepository(repo), gameDetailsRepo),
		Player:     NewPlayerService(repository.NewPlayerRepository(repo)),
		GameDetail: NewGameDetailService(gameDetailsRepo),
		Payment:    NewPaymentService(repository.NewPaymentRepository(repo)),
		Auth:       NewAuthService(userRepo, refreshTokenRepo, passwordService, jwtService),
	}
}
