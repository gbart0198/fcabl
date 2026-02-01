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
	return &Container{
		User:       NewUserService(userRepo, passwordService),
		Game:       NewGameService(repository.NewGameRepository(repo)),
		Team:       NewTeamService(repository.NewTeamRepository(repo)),
		Player:     NewPlayerService(repository.NewPlayerRepository(repo)),
		GameDetail: NewGameDetailService(repository.NewGameDetailRepository(repo)),
		Payment:    NewPaymentService(repository.NewPaymentRepository(repo)),
		Auth:       NewAuthService(userRepo, passwordService, jwtService, cfg),
	}
}
