package observability

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"testing"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

func newTestLogger(t *testing.T, level string) (*slog.Logger, *bytes.Buffer) {
	t.Helper()
	var buf bytes.Buffer
	return NewLogger(LoggerOptions{Level: level, Format: "json", Writer: &buf}), &buf
}

func decodeLines(t *testing.T, buf *bytes.Buffer) []map[string]any {
	t.Helper()
	var records []map[string]any
	for _, line := range strings.Split(strings.TrimSpace(buf.String()), "\n") {
		if line == "" {
			continue
		}
		var m map[string]any
		if err := json.Unmarshal([]byte(line), &m); err != nil {
			t.Fatalf("log line is not JSON: %q: %v", line, err)
		}
		records = append(records, m)
	}
	return records
}

func TestLogger_RedactsSensitiveKeys(t *testing.T) {
	logger, buf := newTestLogger(t, "info")

	logger.Info("test",
		"email", "jane@example.com",
		"password", "hunter2",
		"phone_number", "+15555550123",
		"refresh_token", "abc",
		"Authorization", "Bearer abc",
		"code", "oauth-code",
		"refresh_token_id", int64(42),
		"has_email", true,
		"error_type", "pgconn.PgError",
		"team_id", int64(7),
		"secure_cookies", true,
	)

	rec := decodeLines(t, buf)[0]
	for _, key := range []string{"email", "password", "phone_number", "refresh_token", "Authorization", "code"} {
		if rec[key] != RedactedValue {
			t.Errorf("expected %q to be redacted, got %v", key, rec[key])
		}
	}
	if rec["refresh_token_id"] != float64(42) {
		t.Errorf("expected refresh_token_id to be kept, got %v", rec["refresh_token_id"])
	}
	if rec["has_email"] != true {
		t.Errorf("expected has_email to be kept, got %v", rec["has_email"])
	}
	if rec["error_type"] != "pgconn.PgError" {
		t.Errorf("expected error_type to be kept, got %v", rec["error_type"])
	}
	if rec["secure_cookies"] != true {
		t.Errorf("expected boolean secure_cookies to be kept, got %v", rec["secure_cookies"])
	}
	if rec["team_id"] != float64(7) {
		t.Errorf("expected team_id to be kept, got %v", rec["team_id"])
	}
}

func TestLogger_ScrubsEmailsFromValuesAndErrors(t *testing.T) {
	logger, buf := newTestLogger(t, "info")

	logger.Info("test",
		"error", fmt.Errorf("send to jane.doe+x@example.co.uk failed"),
		"detail", "user bob@example.com not found",
	)

	out := buf.String()
	if strings.Contains(out, "@example") {
		t.Fatalf("expected email addresses to be scrubbed, got %s", out)
	}
	rec := decodeLines(t, buf)[0]
	if rec["error"] != "send to "+RedactedValue+" failed" {
		t.Errorf("unexpected error value %v", rec["error"])
	}
}

func TestLogger_AddsContextFields(t *testing.T) {
	logger, buf := newTestLogger(t, "info")

	ctx := WithUserID(WithRequestID(context.Background(), "req-1"), 99)
	logger.InfoContext(ctx, "plain")
	logger.InfoContext(ctx, "explicit", AppendContextFields(ctx)...)

	records := decodeLines(t, buf)
	for _, rec := range records {
		if rec["request_id"] != "req-1" {
			t.Errorf("%v: expected request_id req-1, got %v", rec["msg"], rec["request_id"])
		}
		if rec["user_id"] != float64(99) {
			t.Errorf("%v: expected user_id 99, got %v", rec["msg"], rec["user_id"])
		}
	}

	// Explicit fields must not be duplicated by the handler.
	lines := strings.Split(strings.TrimSpace(buf.String()), "\n")
	if n := strings.Count(lines[1], `"request_id"`); n != 1 {
		t.Errorf("expected request_id exactly once, found %d times: %s", n, lines[1])
	}
}

func TestLogger_RespectsLevel(t *testing.T) {
	logger, buf := newTestLogger(t, "warn")
	logger.Info("hidden")
	logger.Debug("hidden")
	logger.Warn("shown")

	records := decodeLines(t, buf)
	if len(records) != 1 || records[0]["msg"] != "shown" {
		t.Fatalf("expected only the warn record, got %v", records)
	}
}

func TestErrorAttrs_IncludesPostgresCodeButNotDetail(t *testing.T) {
	pgErr := &pgconn.PgError{
		Code:           "23505",
		ConstraintName: "users_email_key",
		TableName:      "users",
		Detail:         "Key (email)=(jane@example.com) already exists.",
	}
	err := fmt.Errorf("create user: %w", pgErr)

	logger, buf := newTestLogger(t, "info")
	logger.Error("failed", ErrorAttrs(err)...)

	rec := decodeLines(t, buf)[0]
	if rec["pg_code"] != "23505" || rec["pg_constraint"] != "users_email_key" || rec["pg_table"] != "users" {
		t.Errorf("expected postgres attrs, got %v", rec)
	}
	if rec["error_type"] != "pgconn.PgError" {
		t.Errorf("expected root error type, got %v", rec["error_type"])
	}
	if strings.Contains(buf.String(), "jane@example.com") {
		t.Errorf("postgres detail leaked into logs: %s", buf.String())
	}
}

func TestIsNotFound(t *testing.T) {
	if !IsNotFound(fmt.Errorf("wrap: %w", pgx.ErrNoRows)) {
		t.Error("expected wrapped ErrNoRows to be not found")
	}
	if IsNotFound(errors.New("other")) {
		t.Error("expected other error not to be not found")
	}
}
