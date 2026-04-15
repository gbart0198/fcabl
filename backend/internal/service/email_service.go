package service

import (
	"log/slog"

	"github.com/gbart/fcabl-api/internal/config"
	"github.com/resend/resend-go/v3"
)

type EmailService interface {
	SendEmail(request EmailRequest) error
}

type EmailRequest struct {
	Sender      string
	Destination []string
	Subject     string
	Content     string
}

type resendEmailService struct {
	config *config.Config
}

func NewResendEmailService(config *config.Config) EmailService {
	return &resendEmailService{
		config: config,
	}
}

func (s *resendEmailService) SendEmail(request EmailRequest) error {

	client := resend.NewClient(s.config.EmailApiKey)

	params := &resend.SendEmailRequest{
		From:    request.Sender,
		To:      request.Destination,
		Subject: request.Subject,
		Html:    request.Content,
	}

	sent, err := client.Emails.Send(params)
	if err != nil {
		slog.Error("failed to send email", "err", err)
		return err
	}

	slog.Info("email sent", "id", sent.Id, "destination", request.Destination)
	return nil
}
