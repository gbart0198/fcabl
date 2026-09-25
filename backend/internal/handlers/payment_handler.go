package handlers

import (
	"bytes"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strings"

	"github.com/gbart/fcabl-api/internal/models"
	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gbart/fcabl-api/internal/service"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
)

type PaymentHandler struct {
	service service.PaymentService
}

func NewPaymentHandler(service service.PaymentService) *PaymentHandler {
	return &PaymentHandler{service: service}
}

func (h *PaymentHandler) ListPayments(c *gin.Context) {
	ctx := c.Request.Context()

	if idStr := c.Query("id"); idStr != "" {
		id, err := getIntQueryParam("id", c)
		if err != nil {
			slog.WarnContext(ctx, "Invalid payment id query parameter",
				observability.AppendContextFields(ctx, "query_param", "id", "error", err)...,
			)
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid id parameter"})
			return
		}
		payment, err := h.service.GetPaymentByID(ctx, id)
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				slog.WarnContext(ctx, "Payment not found by id",
					observability.AppendContextFields(ctx, "payment_id", id)...,
				)
				c.JSON(http.StatusNotFound, gin.H{"error": "Payment not found"})
				return
			}
			slog.ErrorContext(ctx, "Failed to fetch payment by id",
				observability.AppendContextFields(ctx, "payment_id", id, "error", err)...,
			)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch payment"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"data": payment})
		return
	}

	if transactionID := c.Query("transactionId"); transactionID != "" {
		payment, err := h.service.GetPaymentByTransactionID(ctx, transactionID)
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				slog.WarnContext(ctx, "Payment not found by transaction ID")
				c.JSON(http.StatusNotFound, gin.H{"error": "Payment not found"})
				return
			}
			slog.ErrorContext(ctx, "Failed to fetch payment by transaction ID",
				observability.AppendContextFields(ctx, "error", err)...,
			)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch payment"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"data": payment})
		return
	}

	if userIDStr := c.Query("userId"); userIDStr != "" {
		userID, err := getIntQueryParam("userId", c)
		if err != nil {
			slog.WarnContext(ctx, "Invalid payment userId query parameter",
				observability.AppendContextFields(ctx, "query_param", "userId", "error", err)...,
			)
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid userId parameter"})
			return
		}
		payments, err := h.service.ListPaymentsByUser(ctx, userID)
		if err != nil {
			slog.ErrorContext(ctx, "Failed to list payments by user",
				observability.AppendContextFields(ctx, "user_id", userID, "error", err)...,
			)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch payments"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"data": payments})
		return
	}

	if status := c.Query("status"); status != "" {
		payments, err := h.service.ListPaymentsByStatus(ctx, status)
		if err != nil {
			if strings.HasPrefix(err.Error(), "invalid") {
				slog.WarnContext(ctx, "Invalid payment status filter",
					observability.AppendContextFields(ctx, "status", status, "error", err)...,
				)
				c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
				return
			}
			slog.ErrorContext(ctx, "Failed to list payments by status",
				observability.AppendContextFields(ctx, "status", status, "error", err)...,
			)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch payments"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"data": payments})
		return
	}

	payments, err := h.service.ListPayments(ctx)
	if err != nil {
		slog.ErrorContext(ctx, "Failed to list payments",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch payments"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": payments})
}

func (h *PaymentHandler) CreatePayment(c *gin.Context) {
	ctx := c.Request.Context()
	var req models.CreatePaymentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.WarnContext(ctx, "Invalid create payment request",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	payment, err := h.service.CreatePayment(ctx, req)
	if err != nil {
		slog.WarnContext(ctx, "Create payment request failed",
			observability.AppendContextFields(ctx,
				"user_id", req.UserID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	slog.InfoContext(ctx, "Payment created",
		observability.AppendContextFields(ctx,
			"payment_id", payment.ID,
			"user_id", payment.UserID,
		)...,
	)

	c.JSON(http.StatusCreated, gin.H{"data": payment})
}

func (h *PaymentHandler) CreateCheckoutSession(c *gin.Context) {
	ctx := c.Request.Context()
	slog.InfoContext(ctx, "Checkout session request received")

	callerIDValue, exists := c.Get("userID")
	if !exists {
		slog.WarnContext(ctx, "Checkout session rejected: missing authenticated user")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Authentication required"})
		return
	}

	callerID, ok := callerIDValue.(int64)
	if !ok || callerID <= 0 {
		slog.ErrorContext(ctx, "Checkout session rejected: invalid authenticated user ID")
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid user ID in token"})
		return
	}

	var req models.CreateCheckoutSessionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.WarnContext(ctx, "Invalid checkout session request",
			observability.AppendContextFields(ctx,
				"user_id", callerID,
				"error", err,
			)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	resp, err := h.service.CreateCheckoutSession(ctx, callerID, req.IdempotencyKey, req.Amount)
	if err != nil {
		slog.WarnContext(ctx, "Checkout session creation failed",
			observability.AppendContextFields(ctx,
				"user_id", callerID,
				"amount", req.Amount,
				"error", err,
			)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	slog.InfoContext(ctx, "Checkout session created",
		observability.AppendContextFields(ctx,
			"user_id", callerID,
			"checkout_session_id", resp.CheckoutSessionID,
			"amount", resp.Amount,
		)...,
	)

	c.JSON(http.StatusCreated, gin.H{"data": resp})
}

func (h *PaymentHandler) StripeWebhook(c *gin.Context) {
	ctx := c.Request.Context()
	payload, err := io.ReadAll(c.Request.Body)
	if err != nil {
		slog.WarnContext(ctx, "Failed to read Stripe webhook payload",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to read request body"})
		return
	}
	c.Request.Body = io.NopCloser(bytes.NewBuffer(payload))

	slog.InfoContext(ctx, "Stripe webhook received",
		observability.AppendContextFields(ctx, "payload_bytes", len(payload))...,
	)

	if err := h.service.HandleStripeWebhook(ctx, payload, c.GetHeader("Stripe-Signature")); err != nil {
		slog.WarnContext(ctx, "Stripe webhook handling failed",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	slog.InfoContext(ctx, "Stripe webhook handled successfully")

	c.Status(http.StatusOK)
}

func (h *PaymentHandler) UpdatePaymentStatus(c *gin.Context) {
	ctx := c.Request.Context()
	id, err := getIntPathParam("id", c)
	if err != nil {
		slog.WarnContext(ctx, "Invalid payment ID in path",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payment ID"})
		return
	}

	var req models.UpdatePaymentStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		slog.WarnContext(ctx, "Invalid update payment status request",
			observability.AppendContextFields(ctx, "payment_id", id, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.service.UpdatePaymentStatus(ctx, id, req.Status); err != nil {
		if strings.HasPrefix(err.Error(), "invalid") {
			slog.WarnContext(ctx, "Invalid payment status update",
				observability.AppendContextFields(ctx,
					"payment_id", id,
					"status", req.Status,
					"error", err,
				)...,
			)
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		slog.ErrorContext(ctx, "Failed to update payment status",
			observability.AppendContextFields(ctx,
				"payment_id", id,
				"status", req.Status,
				"error", err,
			)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update payment status"})
		return
	}

	slog.InfoContext(ctx, "Payment status updated",
		observability.AppendContextFields(ctx, "payment_id", id, "status", req.Status)...,
	)

	c.JSON(http.StatusOK, gin.H{"message": "Payment status updated successfully"})
}

func (h *PaymentHandler) DeletePayment(c *gin.Context) {
	ctx := c.Request.Context()
	id, err := getIntPathParam("id", c)
	if err != nil {
		slog.WarnContext(ctx, "Invalid payment ID in path",
			observability.AppendContextFields(ctx, "error", err)...,
		)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payment ID"})
		return
	}

	if err := h.service.DeletePayment(ctx, id); err != nil {
		slog.ErrorContext(ctx, "Failed to delete payment",
			observability.AppendContextFields(ctx, "payment_id", id, "error", err)...,
		)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete payment"})
		return
	}

	slog.InfoContext(ctx, "Payment deleted",
		observability.AppendContextFields(ctx, "payment_id", id)...,
	)

	c.JSON(http.StatusOK, gin.H{"message": "Payment deleted successfully"})
}
