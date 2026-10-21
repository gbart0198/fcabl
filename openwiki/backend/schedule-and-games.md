---
type: "Reference"
title: "Schedule and games"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-e4215624ffabea9a89116188
    resource: repo://backend/internal/handlers/game_handler.go
  - id: openwiki-source-55f231ef1988370466f6fad8
    resource: repo://backend/internal/repository/game_repository.go
  - id: openwiki-source-7ef9577b87d77fb708aa1f0d
    resource: repo://backend/internal/service/game_service.go
  - id: openwiki-source-9da7cc51a6a0a0bb7421a8c6
    resource: repo://backend/internal/sqlc/queries/game_details.sql
  - id: openwiki-source-27be25bcb591c88e1dce59db
    resource: repo://backend/internal/sqlc/queries/games.sql
  - id: openwiki-source-6e27070f61614b8698cf68e5
    resource: repo://backend/internal/sqlc/schema/001_initial_schema.sql
  - id: openwiki-source-3a17101af8333bad2190c2df
    resource: repo://backend/internal/sqlc/schema/006_games_historical.sql
  - id: openwiki-source-84acf8e83489a84c64ce7317
    resource: repo://backend/internal/sqlc/schema/010_allow_fill_in_game_details.sql
  - id: openwiki-source-72d9332c01c4a90a81a9f6a3
    resource: repo://backend/internal/sqlc/schema/011_game_is_playoff.sql
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The game row

A game belongs to two teams and carries a score for each side. The `games`
table holds the home team id, the away team id, the home score, the away
score, the game time, the status, the playoff flag, and the created and updated
timestamps.

The status column has a check constraint. The allowed values are `scheduled`,
`in_progress`, and `completed`, and the default is `scheduled`. Another
constraint forbids the home team and the away team from being the same.

The playoff flag came later. Migration `011_game_is_playoff.sql` adds the
`is_playoff` boolean column to the games table and to the history table, with
the default false. The column is copied into the history table when a schedule
is backed up.

## The include-based reads

The game endpoints accept an `include` query parameter with a comma separated
list. `backend/internal/repository/game_repository.go` implements the two
supported values.

`include=teams` selects the joined query. The joined query reads the game row
together with the home team name and the away team name. Without the flag, the
plain query reads the game row alone.

`include=stats` adds a second query. The repository loads the player stat rows
and then attaches each row to the game with the same id, and it puts the row on
the home side when the stat row's team id equals the game's home team id. It
puts the row on the away side when the team id equals the away team id. A stat
row with no matching team id is dropped.

The same pattern appears in the list by team, in the single game read, and in
the game detail repository, where `include=player` selects the verbose query
that joins the user for the first name, the last name, the jersey number, and
the team id.

## The per-player scoring rows

The `game_details` table holds one row per player per game. Each row has the
game id, the user id, and the score.

The table has a unique constraint on the pair of game id and user id. The
constraint uses the `UNIQUE NULLS NOT DISTINCT` form, so two rows with the same
pair cannot exist. A later migration relaxes the validation so that a game
detail can be filled in for a player who was not on the roster.

The verbose variant of the query joins the users table so the response carries
the player name, the jersey number, and the team id. The plain variant returns
only the game id, the user id, and the score.

## The write paths

The game service exposes these writes.

- `CreateGameWithScore` inserts a game with both scores.
- `CreateGameWithoutScore` inserts a game with the default scores.
- `UpdateGame` replaces the whole row. Every field comes from the request.
- `PartialUpdateGame` updates only the fields that the request carried. The
  generated query uses `COALESCE` on each nullable argument, so a field that
  the request omitted keeps its previous value.
- `DeleteGame` removes one game. The cascading foreign keys remove its detail
  rows.
- `BackupGames` copies the games into the history table.
- `DeleteAllGames` clears the live table.
- `CreateBulkGames` creates a list of games.

The bulk create path loops over the payload and creates one game per
iteration. It is not a transaction. A failure in the middle of the list stops
the loop and returns the error, and the games that were already inserted stay
in the table.

## The season reset

The reset route backs up the schedule and then clears it.

`BackupGamesToHistory` inserts every row of the games table into the
`games_history` table. It copies the teams, the scores, the game time, the
timestamps, the status, and the playoff flag.

`DeleteAllGames` then removes every row from the games table.

`GameHandler.BackupAndDeleteGames` calls the two operations one after the
other. The comment above the call says that the work should be in a
transaction, but that would need a change in the repository layer, so it was
deferred. The practical consequence is that a failure between the two calls
leaves the games backed up but still present in the live table.

See [Round-Robin Schedule Generation](../frontend/schedule-generation.md) for how
the frontend builds the bulk payload, and
[Admin Console, Score Entry, and Team Management](../frontend/admin-console.md)
for the screens that use these endpoints.
