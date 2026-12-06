package observability

import (
	"context"
	"errors"
	"log/slog"
	"reflect"
	"testing"

	"github.com/getsentry/sentry-go"
)

func TestSentrySlogLevels_NeverForwardsDebug(t *testing.T) {
	cases := map[slog.Level][]slog.Level{
		slog.LevelDebug: {slog.LevelInfo, slog.LevelWarn, slog.LevelError},
		slog.LevelInfo:  {slog.LevelInfo, slog.LevelWarn, slog.LevelError},
		slog.LevelWarn:  {slog.LevelWarn, slog.LevelError},
		slog.LevelError: {slog.LevelError},
	}
	for min, want := range cases {
		if got := sentrySlogLevels(min); !reflect.DeepEqual(got, want) {
			t.Errorf("sentrySlogLevels(%v) = %v, want %v", min, got, want)
		}
	}
}

func TestScrubEvent_RemovesSensitiveRequestDataAndEmails(t *testing.T) {
	event := &sentry.Event{
		Message:   "lookup failed for jane@example.com",
		Exception: []sentry.Exception{{Value: "no user jane@example.com"}},
		Request: &sentry.Request{
			Cookies:     "auth_token=abc",
			QueryString: "token=abc",
			Data:        `{"password":"x"}`,
			Headers: map[string]string{
				"Cookie":        "auth_token=abc",
				"Authorization": "Bearer abc",
				"User-Agent":    "test",
			},
		},
	}

	scrubEvent(event)

	if event.Message != "lookup failed for "+RedactedValue {
		t.Errorf("message not scrubbed: %q", event.Message)
	}
	if event.Exception[0].Value != "no user "+RedactedValue {
		t.Errorf("exception not scrubbed: %q", event.Exception[0].Value)
	}
	if event.Request.Cookies != "" || event.Request.QueryString != "" || event.Request.Data != "" {
		t.Errorf("request body/cookies/query not cleared: %+v", event.Request)
	}
	if _, ok := event.Request.Headers["Cookie"]; ok {
		t.Error("Cookie header kept")
	}
	if _, ok := event.Request.Headers["Authorization"]; ok {
		t.Error("Authorization header kept")
	}
	if event.Request.Headers["User-Agent"] != "test" {
		t.Error("harmless header dropped")
	}
}

func TestInitSentry_DisabledWithoutDSN(t *testing.T) {
	enabled, err := InitSentry(SentryOptions{})
	if err != nil || enabled {
		t.Fatalf("InitSentry without DSN = (%v, %v), want (false, nil)", enabled, err)
	}
	// Capturing without a client must be a silent no-op.
	CaptureError(context.Background(), errors.New("boom"), "test", nil)
}
