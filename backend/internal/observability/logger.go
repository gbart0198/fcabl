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

	sentryslog "github.com/getsentry/sentry-go/slog"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

// RedactedValue replaces any attribute value that looks sensitive.
const RedactedValue = "[REDACTED]"

// sensitiveKeyFragments are matched case-insensitively against attribute keys.
// Any key containing one of these is redacted unless it is an identifier or a
// boolean presence flag (see isSafeKey).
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

// sensitiveExactKeys are redacted only on an exact (case-insensitive) match,
// because as substrings they would hit too many harmless keys.
var sensitiveExactKeys = map[string]struct{}{
	"code":  {}, // OAuth authorization code
	"state": {}, // OAuth state
	"to":    {}, // email recipients
	"from":  {},
}

// emailPattern scrubs email addresses that end up inside free-form strings,
// most commonly wrapped error messages from upstream libraries.
var emailPattern = regexp.MustCompile(`[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}`)

// LoggerOptions configures the process-wide logger.
type LoggerOptions struct {
	// Level is one of debug, info, warn, error. Defaults to info.
	Level string
	// Format is json or text. Defaults to json.
	Format string
	// Writer defaults to os.Stdout.
	Writer io.Writer
	// Attrs are attached to every record (e.g. service name).
	Attrs []slog.Attr
	// Sentry also forwards info-and-above records to Sentry Logs, with the
	// same redaction applied. Only set it after InitSentry succeeded.
	Sentry bool
}

// NewLogger builds a logger that redacts sensitive attributes and adds the
// request_id and user_id stored on the context to every *Context log call.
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

	if opts.Sentry {
		sentryHandler := sentryslog.Option{
			LogLevel:    sentrySlogLevels(handlerOpts.Level.Level()),
			ReplaceAttr: redactAttr,
		}.NewSentryHandler(context.Background())
		base = &fanoutHandler{handlers: []slog.Handler{base, sentryHandler}}
	}

	if len(opts.Attrs) > 0 {
		base = base.WithAttrs(opts.Attrs)
	}

	return slog.New(&contextHandler{Handler: base})
}

// fanoutHandler sends each record to every handler that accepts its level.
type fanoutHandler struct {
	handlers []slog.Handler
}

func (h *fanoutHandler) Enabled(ctx context.Context, level slog.Level) bool {
	for _, handler := range h.handlers {
		if handler.Enabled(ctx, level) {
			return true
		}
	}
	return false
}

func (h *fanoutHandler) Handle(ctx context.Context, r slog.Record) error {
	var errs []error
	for _, handler := range h.handlers {
		if handler.Enabled(ctx, r.Level) {
			if err := handler.Handle(ctx, r.Clone()); err != nil {
				errs = append(errs, err)
			}
		}
	}
	return errors.Join(errs...)
}

func (h *fanoutHandler) WithAttrs(attrs []slog.Attr) slog.Handler {
	next := make([]slog.Handler, len(h.handlers))
	for i, handler := range h.handlers {
		next[i] = handler.WithAttrs(attrs)
	}
	return &fanoutHandler{handlers: next}
}

func (h *fanoutHandler) WithGroup(name string) slog.Handler {
	next := make([]slog.Handler, len(h.handlers))
	for i, handler := range h.handlers {
		next[i] = handler.WithGroup(name)
	}
	return &fanoutHandler{handlers: next}
}

// SetupLogger installs the logger as slog's default, which also routes the
// standard library "log" package through it.
func SetupLogger(opts LoggerOptions) *slog.Logger {
	logger := NewLogger(opts)
	slog.SetDefault(logger)
	return logger
}

// ParseLevel converts a level name to a slog.Level, defaulting to Info.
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

// contextHandler adds request-scoped fields from the context unless the
// caller already supplied them, so log lines from deep in the call stack
// (services, repositories) can still be correlated with a request.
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
	// A boolean cannot carry a secret, so flags like secure_cookies are kept.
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

// isSafeKey allows identifiers and presence flags such as refresh_token_id or
// has_email, which describe sensitive data without containing it.
func isSafeKey(k string) bool {
	return strings.HasSuffix(k, "_id") ||
		strings.HasSuffix(k, "_ids") ||
		strings.HasSuffix(k, "_type") ||
		strings.HasPrefix(k, "has_") ||
		strings.HasPrefix(k, "is_")
}

// ScrubString removes email addresses from free-form text.
func ScrubString(s string) string {
	return emailPattern.ReplaceAllString(s, RedactedValue)
}

// ErrorAttrs returns the standard attributes for an error: the message, the
// concrete type of the innermost wrapped error, and for Postgres errors the
// SQLSTATE code and constraint name. The Postgres detail field is never
// included because it echoes row values (emails, names) back.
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

// IsNotFound reports whether err means a lookup matched no rows.
func IsNotFound(err error) bool {
	return errors.Is(err, pgx.ErrNoRows)
}
