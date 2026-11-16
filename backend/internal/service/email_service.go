package service

import (
	"log/slog"
	"time"

	"github.com/gbart/fcabl-api/internal/config"
	"github.com/gbart/fcabl-api/internal/observability"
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

	// Recipients are deliberately not logged; callers log the user_id.
	startedAt := time.Now()
	sent, err := client.Emails.Send(params)
	if err != nil {
		slog.Error("Failed to send email via Resend",
			append(observability.ErrorAttrs(err),
				"subject", request.Subject,
				"recipient_count", len(request.Destination),
				"duration", time.Since(startedAt),
			)...,
		)
		return err
	}

	slog.Info("Email sent via Resend",
		"resend_email_id", sent.Id,
		"subject", request.Subject,
		"recipient_count", len(request.Destination),
		"duration", time.Since(startedAt),
	)
	return nil
}
