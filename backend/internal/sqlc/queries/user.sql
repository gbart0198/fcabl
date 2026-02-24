-- name: CreateUser :one
INSERT INTO users (email, phone_number, password_hash, first_name, last_name, role)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING *;

-- name: GetUserById :one
SELECT id, email, phone_number, first_name, last_name, role, created_at, updated_at
FROM users WHERE id = $1;

-- name: GetUserPlayerProfile :one
SELECT id, email, phone_number, first_name, last_name, role, created_at, updated_at
FROM users WHERE id = $1;

-- name: ListUsers :many
SELECT id, email, phone_number, first_name, last_name, role, created_at, updated_at
FROM users
order by id;

-- name: UpdateUser :exec
UPDATE users
SET email = $1, phone_number = $2, first_name = $3, last_name = $4, role = $5, updated_at = NOW()
WHERE id = $6;

-- name: UpdateUserEmail :exec
UPDATE users
set email = $1, updated_at = NOW()
where id = $2;

-- name: UpdateUserPhoneNumber :exec
UPDATE users
set phone_number = $1, updated_at = NOW()
WHERE id = $2;

-- name: UpdateUserName :exec
UPDATE users
set first_name = $1, last_name = $2, updated_at = NOW()
WHERE id = $3;

-- name: UpdateUserRole :exec
UPDATE users
set role = $1, updated_at = NOW()
WHERE id = $2;

-- name: UpdateUserPassword :exec
UPDATE users
SET password_hash = $1, updated_at = $2, updated_at = NOW()
WHERE id = $3;

-- name: DeleteUser :exec
DELETE FROM users
where id = $1;

-- name: GetUserByEmailWithPassword :one
SELECT id, email, phone_number, password_hash, first_name, last_name, role, created_at, updated_at, google_id
FROM users WHERE email = $1;

-- name: GetUserByEmail :one
SELECT id, email, phone_number, first_name, last_name, role, created_at, updated_at
FROM users WHERE email = $1;

-- name: UpdateUserDynamic :exec
UPDATE users
SET
  email = COALESCE(sqlc.narg('email'), email),
  first_name = COALESCE(sqlc.narg('first_name'), first_name),
  last_name = COALESCE(sqlc.narg('last_name'), last_name),
  role = COALESCE(sqlc.narg('role'), role),
  phone_number = COALESCE(sqlc.narg('phone_number'), phone_number),
  updated_at = NOW()
WHERE id = sqlc.arg('id');

-- name: GetUserByGoogleID :one
SELECT id, email, phone_number, first_name, last_name, role, created_at, updated_at, google_id
FROM users WHERE google_id = $1;

-- name: CreateOAuthUser :one
INSERT INTO users (email, first_name, last_name, role, google_id)
VALUES ($1, $2, $3, 'normal', $4)
RETURNING id, email, phone_number, first_name, last_name, role, created_at, updated_at, google_id;

-- name: SetGoogleID :exec
UPDATE users SET google_id = $1, updated_at = NOW() WHERE id = $2;
