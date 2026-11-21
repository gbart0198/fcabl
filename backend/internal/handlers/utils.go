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

func logRequestError(c *gin.Context, msg string, err error, attrs ...any) {
	ctx := c.Request.Context()
	level := slog.LevelError
	if observability.IsNotFound(err) || errors.Is(err, context.Canceled) {
		level = slog.LevelWarn
	}
	fields := append(observability.ErrorAttrs(err), "route", c.FullPath())
	slog.Log(ctx, level, msg, append(fields, attrs...)...)
}

func logInvalidRequest(c *gin.Context, msg string, err error, attrs ...any) {
	ctx := c.Request.Context()
	fields := append(observability.ErrorAttrs(err), "route", c.FullPath())
	slog.WarnContext(ctx, msg, append(fields, attrs...)...)
}

func logAction(c *gin.Context, msg string, attrs ...any) {
	slog.InfoContext(c.Request.Context(), msg, attrs...)
}
