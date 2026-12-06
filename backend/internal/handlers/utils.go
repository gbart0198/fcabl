package handlers

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"strconv"

	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gin-gonic/gin"
)

var (
	ErrParamEmpty = errors.New("query parameter is empty")
	ErrParamParse = errors.New("failed to parse query parameter")
)

func getIntQueryParam(paramName string, c *gin.Context) (int64, error) {
	stringValue := c.Query(paramName)

	if stringValue == "" {
		return 0, fmt.Errorf("%w: parameter '%s' is empty", ErrParamEmpty, paramName)
	}

	value, err := strconv.ParseInt(stringValue, 10, 64)
	if err != nil {
		return 0, fmt.Errorf("%w: parameter '%s' value '%s' is not a valid integer.", ErrParamParse, paramName, stringValue)
	}

	return value, nil
}

func getIntPathParam(paramName string, c *gin.Context) (int64, error) {
	stringValue := c.Param(paramName)

	if stringValue == "" {
		return 0, fmt.Errorf("%w: parameter '%s' is empty", ErrParamEmpty, paramName)
	}
	value, err := strconv.ParseInt(stringValue, 10, 64)

	if err != nil {
		return 0, fmt.Errorf("%w: parameter '%s' value '%s' is not a valid integer.",
			ErrParamParse, paramName, stringValue)
	}

	return value, nil
}

// getBoolQueryParam returns the boolean value of the query parameter with the given name.
// If the parameter is empty or not a valid boolean, it logs an error and returns false.
func getBoolQueryParam(paramName string, c *gin.Context) bool {
	ctx := c.Request.Context()
	stringValue := c.Query(paramName)

	if stringValue == "" {
		slog.WarnContext(ctx, "Boolean query parameter is empty",
			observability.AppendContextFields(ctx,
				"param", paramName,
				"error", ErrParamEmpty,
			)...,
		)
		return false
	}

	value, err := strconv.ParseBool(stringValue)

	if err != nil {
		slog.WarnContext(ctx, "Failed to parse boolean query parameter",
			observability.AppendContextFields(ctx,
				"param", paramName,
				"value", stringValue,
				"error", err,
			)...,
		)
		return false
	}

	return value
}

// logRequestError logs a failed operation at the request boundary. Not-found
// results and client cancellations are logged at warn level; everything else
// is an error. request_id and user_id are added from the request context.
func logRequestError(c *gin.Context, msg string, err error, attrs ...any) {
	ctx := c.Request.Context()
	level := slog.LevelError
	if observability.IsNotFound(err) || errors.Is(err, context.Canceled) {
		level = slog.LevelWarn
	}
	fields := append(observability.ErrorAttrs(err), "route", c.FullPath())
	slog.Log(ctx, level, msg, append(fields, attrs...)...)
	if level == slog.LevelError {
		observability.CaptureError(ctx, err, msg, map[string]string{"route": c.FullPath()})
	}
}

// logInvalidRequest logs a request rejected for bad input. Binding errors
// name the offending field but not its value.
func logInvalidRequest(c *gin.Context, msg string, err error, attrs ...any) {
	ctx := c.Request.Context()
	fields := append(observability.ErrorAttrs(err), "route", c.FullPath())
	slog.WarnContext(ctx, msg, append(fields, attrs...)...)
}

// logAction records a successful state-changing operation, giving an audit
// trail of admin changes keyed by the acting user_id.
func logAction(c *gin.Context, msg string, attrs ...any) {
	slog.InfoContext(c.Request.Context(), msg, attrs...)
}
