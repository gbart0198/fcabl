-- name: ListGameDetailsById :many
SELECT * from game_details
where id = $1;

-- name: ListGameDetailsByGameId :many
SELECT * from game_details
WHERE game_id = $1;

-- name: ListGameDetailsByGameIdVerbose :many
SELECT gd.id, gd.user_id, gd.game_id, u.team_id, u.first_name, u.last_name, u.jersey_number, gd.score
FROM game_details as gd
LEFT JOIN users as u on u.id = gd.user_id
where gd.game_id = $1
order by game_id, team_id;

-- name: ListGameDetailsByUserId :many
SELECT * from game_details
WHERE user_id = $1;

-- name: ListGameDetailsByUserIdVerbose :many
SELECT gd.id, gd.user_id, gd.game_id, u.team_id, u.first_name, u.last_name, u.jersey_number, gd.score
FROM game_details as gd
LEFT JOIN users as u on u.id = gd.user_id
where gd.user_id = $1
order by game_id, team_id;

-- name: ListGameDetailsByTeamId :many
SELECT *
FROM game_details
WHERE user_id IN
  (SELECT id FROM users WHERE team_id = $1);

-- name: ListGameDetails :many
SELECT * FROM game_details;

-- name: ListGameDetailsVerbose :many
SELECT gd.id, gd.user_id, gd.game_id, u.team_id, u.first_name, u.last_name, u.jersey_number, gd.score
FROM game_details as gd
LEFT JOIN users as u on u.id = gd.user_id
order by game_id, team_id;

-- name: ListGameDetailsByTeamIdVerbose :many
SELECT gd.id, gd.user_id, gd.game_id, u.team_id, u.first_name, u.last_name, u.jersey_number, gd.score
FROM game_details as gd
LEFT JOIN users as u on u.id = gd.user_id
where u.team_id = $1
order by game_id, team_id;

-- name: CreateGameDetails :one
INSERT INTO game_details
(game_id, user_id, score)
VALUES ($1, $2, $3)
RETURNING id;

-- name: UpdateGameDetailsScore :exec
UPDATE game_details
SET score = $3
WHERE game_id = $1 AND user_id = $2;

-- name: DeleteGameDetailsByGameAndUser :exec
DELETE FROM game_details
WHERE game_id = $1 AND user_id = $2;

-- name: DeleteGameDetailsByGame :exec
DELETE FROM game_details
WHERE game_id = $1;

-- name: DeleteGameDetailsByUser :exec
DELETE FROM game_details
WHERE user_id = $1;

-- name: DeleteGameDetails :exec
DELETE FROM game_details
WHERE id = $1;

-- name: DeleteGameDetailsByTeam :exec
DELETE FROM game_details
WHERE user_id IN
  ( SELECT id FROM users WHERE team_id = $1 );
