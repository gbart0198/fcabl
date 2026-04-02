-- name: CreatePayment :one
INSERT INTO payments (user_id, transaction_id, amount, status, payment_date)
VALUES ($1, $2, $3, $4, NOW())
RETURNING *;

-- name: GetPaymentById :one
SELECT * FROM payments WHERE id = $1;

-- name: GetPaymentByTransactionId :one
SELECT * FROM payments WHERE transaction_id = $1;

-- name: ListPayments :many
SELECT * FROM payments
ORDER BY payment_date DESC;

-- name: ListPaymentsByUser :many
SELECT * FROM payments
WHERE user_id = $1
ORDER BY payment_date DESC;

-- name: ListPaymentsByStatus :many
SELECT * FROM payments
WHERE status = $1
ORDER BY payment_date DESC;

-- name: UpdatePaymentStatus :exec
UPDATE payments
SET status = $1
WHERE id = $2;

-- name: DeletePayment :exec
DELETE FROM payments
WHERE id = $1;

-- name: GetPaymentWithUser :one
SELECT py.*, u.email, u.first_name, u.last_name
FROM payments py
INNER JOIN users u ON py.user_id = u.id
WHERE py.id = $1;

-- name: ListPaymentsWithUser :many
SELECT py.*, u.email, u.first_name, u.last_name
FROM payments py
INNER JOIN users u ON py.user_id = u.id
ORDER BY py.payment_date DESC;

-- name: GetUserPaymentSummary :one
SELECT 
    user_id,
    COUNT(*) as total_payments,
    SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END) as total_paid,
    SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) as total_pending,
    SUM(CASE WHEN status = 'failed' THEN amount ELSE 0 END) as total_failed
FROM payments
WHERE user_id = $1
GROUP BY user_id;
