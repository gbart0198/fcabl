package repository

import (
	"context"
	"log/slog"
	"time"

	"github.com/gbart/fcabl-api/internal/observability"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/jackc/pgx/v5/pgtype"
)

func toPgInt8Nullable(n models.Nullable[int64]) (pgtype.Int8, bool) {
	if !n.Set {
		// Key was absent — caller should skip updating this column.
		return pgtype.Int8{Valid: false}, false
	}
	if n.Val == 0 {
		// Key was explicitly null — clear the column.
		return pgtype.Int8{Valid: false}, true
	}
	return pgtype.Int8{Int64: n.Val, Valid: true}, true
}

func createIncludesMap(includes []string) map[string]bool {
	includesMap := make(map[string]bool)
	for _, include := range includes {
		includesMap[include] = true
	}

	return includesMap
}
func toText(s *string) pgtype.Text {
	if s == nil {
		return pgtype.Text{Valid: false}
	}
	return pgtype.Text{String: *s, Valid: true}
}

func toPgInt4(i *int32) pgtype.Int4 {
	if i == nil {
		return pgtype.Int4{Valid: false}
	}
	return pgtype.Int4{Int32: *i, Valid: true}
}

func toPgInt8(i *int64) pgtype.Int8 {
	if i == nil {
		return pgtype.Int8{Valid: false}
	}
	return pgtype.Int8{Int64: *i, Valid: true}
}

// toPgBool converts an optional boolean into a nullable pgtype.Bool.
// A nil pointer produces an invalid value, so the column keeps its value.
func toPgBool(b *bool) pgtype.Bool {
	if b == nil {
		return pgtype.Bool{Valid: false}
	}
	return pgtype.Bool{Bool: *b, Valid: true}
}

func stringPtr(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}

func pgTimestampToTimePtr(ts pgtype.Timestamp) *time.Time {
	if !ts.Valid {
		return nil
	}
	t := ts.Time
	return &t
}

func timePtrtoPgTimestamp(ts *time.Time) pgtype.Timestamp {
	var pgTs pgtype.Timestamp
	if ts != nil {
		pgTs.Valid = true
		pgTs.Time = *ts
	} else {
		pgTs.Valid = false
	}

	return pgTs
}

func textPtr(t pgtype.Text) *string {
	if !t.Valid {
		return nil
	}
	return &t.String
}

func int8Ptr(i pgtype.Int8) *int64 {
	if !i.Valid {
		return nil
	}
	return &i.Int64
}

func int4Ptr(i pgtype.Int4) *int32 {
	if !i.Valid {
		return nil
	}
	return &i.Int32
}

// logQueryError records a failed query at debug level and returns err
// unchanged. Handlers and services log the failure once at error level with
// the request's identifiers; this adds the exact repository operation when
// LOG_LEVEL=debug, correlated by the request ID carried on ctx.
func logQueryError(ctx context.Context, operation string, err error, attrs ...any) error {
	if err == nil {
		return nil
	}
	fields := append([]any{"operation", operation, "not_found", observability.IsNotFound(err)}, observability.ErrorAttrs(err)...)
	slog.DebugContext(ctx, "Repository query failed", append(fields, attrs...)...)
	return err
}
