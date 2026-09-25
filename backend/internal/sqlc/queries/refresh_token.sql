-- name: GetRefreshTokenByHash :one
SELECT id, user_id, token_hash, valid, next_token_id, expires_at
FROM refresh_token
WHERE token_hash = $1;

-- name: CreateNewRefreshToken :one
INSERT INTO refresh_token (user_id, token_hash, expires_at)
VALUES ($1, $2, $3)
RETURNING id, user_id, token_hash, valid, next_token_id, expires_at;

-- name: CreateNextRefreshToken :one
WITH new_token AS (
    INSERT INTO refresh_token (user_id, token_hash, expires_at)
    VALUES ($1, $2, $3)
    RETURNING id, user_id, token_hash, valid, expires_at
),
updated_old AS (
    UPDATE refresh_token old
    SET next_token_id = nt.id,
        valid = FALSE,
        updated_at = NOW()
    FROM new_token nt
    WHERE old.id = $4
    RETURNING old.*
)
SELECT *
FROM new_token;

-- name: InvalidateRefreshTokenFamily :exec
WITH RECURSIVE token_family AS (
    SELECT rt.id, rt.next_token_id
    FROM refresh_token rt
    WHERE rt.id = $1
    UNION
    SELECT rt.id, rt.next_token_id
    FROM refresh_token rt
    INNER JOIN token_family tf 
        ON rt.id = tf.next_token_id
    WHERE rt.valid = TRUE
)
UPDATE refresh_token
SET valid = FALSE, updated_at = NOW()
WHERE id IN 
    (SELECT id FROM token_family);

-- name: InvalidateRefreshTokensByUserID :exec
UPDATE refresh_token
SET valid = FALSE, updated_at = NOW()
WHERE user_id = $1
  AND valid = TRUE;
