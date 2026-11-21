package observability

import (
	"context"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"os"
	"regexp"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

const RedactedValue = "[REDACTED]"

var sensitiveKeyFragments = []string{
	"password",
	"passwd",
	"secret",
	"token",
	"cookie",
	"authorization",
	"api_key",
	"apikey",
	"email",
	"phone",
	"otp",
}

var sensitiveExactKeys = map[string]struct{}{
	"code":  {},
	"state": {},
	"to":    {},
	"from":  {},
}

var emailPattern = regexp.MustCompile(`[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}`)

type LoggerOptions struct {
	Level  string
	Format string
	Writer io.Writer
	Attrs  []slog.Attr
}

func NewLogger(opts LoggerOptions) *slog.Logger {
	w := opts.Writer
	if w == nil {
		w = os.Stdout
	}

	handlerOpts := &slog.HandlerOptions{
		Level:       ParseLevel(opts.Level),
		ReplaceAttr: redactAttr,
	}

	var base slog.Handler
	if strings.EqualFold(strings.TrimSpace(opts.Format), "text") {
		base = slog.NewTextHandler(w, handlerOpts)
	} else {
		base = slog.NewJSONHandler(w, handlerOpts)
	}

	if len(opts.Attrs) > 0 {
		base = base.WithAttrs(opts.Attrs)
	}

	return slog.New(&contextHandler{Handler: base})
}

func SetupLogger(opts LoggerOptions) *slog.Logger {
	logger := NewLogger(opts)
	slog.SetDefault(logger)
	return logger
}

func ParseLevel(level string) slog.Level {
	switch strings.ToLower(strings.TrimSpace(level)) {
	case "debug":
		return slog.LevelDebug
	case "warn", "warning":
		return slog.LevelWarn
	case "error":
		return slog.LevelError
	default:
		return slog.LevelInfo
	}
}

type contextHandler struct {
	slog.Handler
}

func (h *contextHandler) Handle(ctx context.Context, r slog.Record) error {
	if ctx != nil {
		requestID := RequestIDFromContext(ctx)
		userID, hasUserID := UserIDFromContext(ctx)

		if requestID != "" || hasUserID {
			var seenRequestID, seenUserID bool
			r.Attrs(func(a slog.Attr) bool {
				switch a.Key {
				case "request_id":
					seenRequestID = true
				case "user_id":
					seenUserID = true
				}
				return true
			})

			if requestID != "" && !seenRequestID {
				r.AddAttrs(slog.String("request_id", requestID))
			}
			if hasUserID && !seenUserID {
				r.AddAttrs(slog.Int64("user_id", userID))
			}
		}
	}

	return h.Handler.Handle(ctx, r)
}

func (h *contextHandler) WithAttrs(attrs []slog.Attr) slog.Handler {
	return &contextHandler{Handler: h.Handler.WithAttrs(attrs)}
}

func (h *contextHandler) WithGroup(name string) slog.Handler {
	return &contextHandler{Handler: h.Handler.WithGroup(name)}
}

func redactAttr(_ []string, a slog.Attr) slog.Attr {
	if a.Value.Kind() != slog.KindBool && isSensitiveKey(a.Key) {
		return slog.String(a.Key, RedactedValue)
	}

	switch a.Value.Kind() {
	case slog.KindString:
		if s := a.Value.String(); emailPattern.MatchString(s) {
			return slog.String(a.Key, ScrubString(s))
		}
	case slog.KindAny:
		if err, ok := a.Value.Any().(error); ok && err != nil {
			return slog.String(a.Key, ScrubString(err.Error()))
		}
	}

	return a
}

func isSensitiveKey(key string) bool {
	k := strings.ToLower(key)

	if _, ok := sensitiveExactKeys[k]; ok {
		return true
	}
	if isSafeKey(k) {
		return false
	}
	for _, fragment := range sensitiveKeyFragments {
		if strings.Contains(k, fragment) {
			return true
		}
	}
	return false
}

func isSafeKey(k string) bool {
	return strings.HasSuffix(k, "_id") ||
		strings.HasSuffix(k, "_ids") ||
		strings.HasSuffix(k, "_type") ||
		strings.HasPrefix(k, "has_") ||
		strings.HasPrefix(k, "is_")
}

func ScrubString(s string) string {
	return emailPattern.ReplaceAllString(s, RedactedValue)
}

func ErrorAttrs(err error) []any {
	if err == nil {
		return nil
	}

	root := err
	for {
		next := errors.Unwrap(root)
		if next == nil {
			break
		}
		root = next
	}

	attrs := []any{"error", err, "error_type", strings.TrimPrefix(fmt.Sprintf("%T", root), "*")}

	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		attrs = append(attrs, "pg_code", pgErr.Code)
		if pgErr.ConstraintName != "" {
			attrs = append(attrs, "pg_constraint", pgErr.ConstraintName)
		}
		if pgErr.TableName != "" {
			attrs = append(attrs, "pg_table", pgErr.TableName)
		}
	}

	return attrs
}

func IsNotFound(err error) bool {
	return errors.Is(err, pgx.ErrNoRows)
}
