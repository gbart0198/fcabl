package observability

import (
	"context"
	"log/slog"
	"strconv"
	"strings"
	"time"

	"github.com/getsentry/sentry-go"
)

// SentryOptions configures error, tracing and log reporting to Sentry.
type SentryOptions struct {
	// DSN is the project's client key. Sentry stays disabled when it is empty.
	DSN              string
	Environment      string
	Release          string
	TracesSampleRate float64
	ServerName       string
}

// InitSentry initializes the Sentry SDK. It returns false without error when
// no DSN is configured, so local development and tests run without Sentry.
func InitSentry(opts SentryOptions) (bool, error) {
	if strings.TrimSpace(opts.DSN) == "" {
		return false, nil
	}

	err := sentry.Init(sentry.ClientOptions{
		Dsn:              opts.DSN,
		Environment:      opts.Environment,
		Release:          opts.Release,
		ServerName:       opts.ServerName,
		EnableTracing:    true,
		TracesSampleRate: opts.TracesSampleRate,
		AttachStacktrace: true,
		// Request headers, cookies and client IPs stay out of Sentry; events are
		// correlated by request_id and user_id instead.
		SendDefaultPII: false,
		BeforeSend: func(event *sentry.Event, _ *sentry.EventHint) *sentry.Event {
			scrubEvent(event)
			return event
		},
		BeforeSendTransaction: func(event *sentry.Event, _ *sentry.EventHint) *sentry.Event {
			scrubEvent(event)
			return event
		},
		BeforeSendLog: func(log *sentry.Log) *sentry.Log {
			log.Body = ScrubString(log.Body)
			return log
		},
	})
	if err != nil {
		return false, err
	}
	return true, nil
}

// FlushSentry waits for buffered events to be delivered. It is a no-op when
// Sentry is not initialized.
func FlushSentry() {
	sentry.Flush(2 * time.Second)
}

// SetSentryUser identifies the request's user on its Sentry scope by ID only.
func SetSentryUser(ctx context.Context, userID int64) {
	if hub := sentry.GetHubFromContext(ctx); hub != nil && userID > 0 {
		hub.Scope().SetUser(sentry.User{ID: strconv.FormatInt(userID, 10)})
	}
}

// CaptureError reports a handled error as a Sentry issue on the request's hub,
// so it is linked to the active trace and carries the request and user IDs.
func CaptureError(ctx context.Context, err error, msg string, tags map[string]string) {
	if err == nil {
		return
	}
	hub := sentry.GetHubFromContext(ctx)
	if hub == nil {
		hub = sentry.CurrentHub()
	}
	if hub.Client() == nil {
		return
	}

	hub.WithScope(func(scope *sentry.Scope) {
		scope.SetTag("log_message", msg)
		if requestID := RequestIDFromContext(ctx); requestID != "" {
			scope.SetTag("request_id", requestID)
		}
		if userID, ok := UserIDFromContext(ctx); ok && userID > 0 {
			scope.SetUser(sentry.User{ID: strconv.FormatInt(userID, 10)})
		}
		for key, value := range tags {
			if value != "" {
				scope.SetTag(key, value)
			}
		}
		hub.CaptureException(err)
	})
}

// sentrySlogLevels returns the slog levels forwarded to Sentry Logs: the
// configured minimum level and above, but never debug.
func sentrySlogLevels(min slog.Level) []slog.Level {
	if min < slog.LevelInfo {
		min = slog.LevelInfo
	}
	var levels []slog.Level
	for _, level := range []slog.Level{slog.LevelInfo, slog.LevelWarn, slog.LevelError} {
		if level >= min {
			levels = append(levels, level)
		}
	}
	return levels
}

func scrubEvent(event *sentry.Event) {
	if event == nil {
		return
	}
	event.Message = ScrubString(event.Message)
	for i := range event.Exception {
		event.Exception[i].Value = ScrubString(event.Exception[i].Value)
	}
	if event.Request != nil {
		event.Request.Cookies = ""
		event.Request.QueryString = ""
		event.Request.Data = ""
		for name := range event.Request.Headers {
			if isSensitiveKey(name) {
				delete(event.Request.Headers, name)
			}
		}
	}
}
