-- name: CreateUser :one
INSERT INTO users (email, phone_number, password_hash, first_name, last_name, role, jersey_number, team_id, fee_remainder)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
RETURNING *;

-- name: CreateUserSimple :one
INSERT INTO users (email, first_name, last_name, role)
VALUES ($1, $2, $3, $4)
RETURNING *;

-- name: GetUserById :one
SELECT id, email, phone_number, first_name, last_name, role, jersey_number, team_id, fee_remainder, created_at, updated_at, email_verified
FROM users WHERE id = $1;

-- name: ListUsers :many
SELECT id, email, phone_number, first_name, last_name, role, jersey_number, team_id, fee_remainder, created_at, updated_at, email_verified
FROM users
order by id;

-- name: ListUsersSimple :many
SELECT id, first_name, last_name, jersey_number, team_id
FROM users
order by id;

-- name: UpdateUser :exec
UPDATE users
SET email = $1, phone_number = $2, first_name = $3, last_name = $4, role = $5, jersey_number = $6, team_id = $7, fee_remainder = $8, updated_at = NOW()
WHERE id = $9;

-- name: UpdateUserPassword :exec
UPDATE users
SET password_hash = $1, updated_at = NOW()
WHERE id = $2;

-- name: DeleteUser :exec
DELETE FROM users
where id = $1;

-- name: GetUserByEmailWithPassword :one
SELECT id, email, phone_number, password_hash, first_name, last_name, role, created_at, updated_at, google_id, email_verified
FROM users WHERE email = $1;

-- name: GetUserByEmail :one
SELECT id, email, phone_number, first_name, last_name, role, created_at, updated_at, email_verified
FROM users WHERE email = $1;

-- name: UpdateUserDynamic :exec
UPDATE users
SET
  first_name = COALESCE(sqlc.narg('first_name'), first_name),
  last_name = COALESCE(sqlc.narg('last_name'), last_name),
  phone_number = COALESCE(sqlc.narg('phone_number'), phone_number),
  jersey_number = COALESCE(sqlc.narg('jersey_number'), jersey_number),
  team_id = COALESCE(sqlc.narg('team_id'), team_id),
  updated_at = NOW()
WHERE id = sqlc.arg('id');

-- name: GetUserByGoogleID :one
SELECT id, email, phone_number, first_name, last_name, role, created_at, updated_at, google_id, email_verified
FROM users WHERE google_id = $1;

-- name: CreateOAuthUser :one
INSERT INTO users (email, first_name, last_name, role, google_id, email_verified)
VALUES ($1, $2, $3, 'player', $4, $5)
RETURNING id, email, phone_number, first_name, last_name, role, created_at, updated_at, google_id, email_verified;

-- name: SetGoogleID :exec
UPDATE users SET google_id = $1, updated_at = NOW() WHERE id = $2;

-- name: ClearUserTeamID :exec
UPDATE users SET team_id = NULL, updated_at = NOW() WHERE id = $1;
