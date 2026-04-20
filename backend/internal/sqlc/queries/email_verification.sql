-- name: GetEmailVerificationToken :one
SELECT token, user_id, expires_at, valid
FROM email_verification_tokens
WHERE token = $1
AND valid = TRUE;

-- name: CreateEmailVerificationToken :one
INSERT INTO email_verification_tokens (user_id, token, expires_at)
VALUES ($1, $2, $3)
RETURNING id;

-- name: InvalidateEmailVerificationToken :exec
UPDATE email_verification_tokens
SET valid = FALSE
WHERE token = $1;

-- name: VerifyUserEmail :exec
UPDATE users
SET email_verified = TRUE, updated_at = NOW()
WHERE id = $1;

-- name: GetLatestEmailVerificationTokenByUserID :one
SELECT token, user_id, expires_at, created_at, valid
FROM email_verification_tokens
WHERE user_id = $1
ORDER BY created_at DESC, id DESC
LIMIT 1;

-- name: InvalidateEmailVerificationTokensByUserID :exec
UPDATE email_verification_tokens
SET valid = FALSE
WHERE user_id = $1
AND valid = TRUE;
