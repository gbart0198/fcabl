package service

import (
	"log/slog"

	"github.com/gbart/fcabl-api/internal/config"
	"github.com/resend/resend-go/v3"
)

type EmailService interface {
	SendEmail(sender string, destination []string, subject string, content string) error
}

type resendEmailService struct {
	config *config.Config
}

func NewResendEmailService(config *config.Config) EmailService {
	return &resendEmailService{
		config: config,
	}
}

func (s *resendEmailService) SendEmail(sender string, destinations []string, subject string, content string) error {

	client := resend.NewClient(s.config.EmailApiKey)

	params := &resend.SendEmailRequest{
		From:    sender,
		To:      destinations,
		Subject: subject,
		Html:    content,
	}

	sent, err := client.Emails.Send(params)
	if err != nil {
		slog.Error("failed to send email", "err", err)
		return err
	}

	slog.Info("email sent", "id", sent.Id, "destination", destinations)
	return nil
}
