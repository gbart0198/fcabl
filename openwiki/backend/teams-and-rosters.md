---
type: "Reference"
title: "Teams and rosters"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-a15b8ae6d53375cc03614e9f
    resource: repo://backend/internal/handlers/team_handler.go
  - id: openwiki-source-d76f306e1d7341551e8fe7a3
    resource: repo://backend/internal/repository/team_repository.go
  - id: openwiki-source-2cd158ee90e8b0b19ad044de
    resource: repo://backend/internal/service/team_service.go
  - id: openwiki-source-c7e563ef2eeeb4ac2cd0e83b
    resource: repo://backend/internal/sqlc/queries/teams.sql
  - id: openwiki-source-6e27070f61614b8698cf68e5
    resource: repo://backend/internal/sqlc/schema/001_initial_schema.sql
  - id: openwiki-source-ab96a50b68625a53c14d5cea
    resource: repo://backend/router/router.go
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The team record

A team holds almost nothing. The `teams` table has an id, a unique name, and
the created and updated timestamps.

Roster membership does not live on the team. It lives on the user row, which
has a nullable `team_id` foreign key that points at a team. The foreign key
uses `ON DELETE SET NULL`, so deleting a team leaves its former players without
a team instead of deleting them. A user without a team is a valid state, and the
frontend treats an incomplete profile as one that still needs a team.

## The team service composes two repositories

`backend/internal/service/team_service.go` holds the team service. It receives
two repositories: the team repository and the game detail repository.

Most of the service forwards to the team repository. The one exception is
`GetTeamStats`, which asks the game detail repository for the stat rows of the
players in that team. The team repository does not serve the stats read.

## The team reads

The team endpoints serve five reads.

`ListTeams` returns the teams. Without the `players` include flag, it uses the
plain query and returns one team per row. With the flag, it uses the left join
query and rebuilds the teams from the rows.

`GetTeam` returns one team by id.

`GetTeamRoster` returns the players in a team. The query joins the users table
and returns the user id, the first name, the last name, and the jersey number.

`GetTeamSchedule` returns the games of a team. The query joins the games table
with the teams table twice, once for the home name and once for the away
name, and it keeps the games where the team plays at home or away.

`GetTeamStats` returns the stat rows of the players in a team. The query
selects the game detail rows where the user id belongs to a set of users with
that team id.

## Rebuilding the teams from the joined rows

`ListTeams` with the `players` flag needs a reconstruction step, because the
left join returns one row per player and a team with no players still returns
one row with a null user id.

`backend/internal/repository/team_repository.go` keeps a map from the team id
to the team. For each row it looks up the team. When the team is new, it
creates the response and puts it in the map. It then appends the player to the
team, but only when the user id is valid. A team with no players therefore
appears in the result with an empty player list rather than being skipped.

The same repository file holds a `toTeamResponse` and a `toUserResponse`
converter for each row type, so the row-to-model mapping stays next to the
query that produced the row.

## The team writes

Three write operations exist.

| Operation | Route | Access |
| --- | --- | --- |
| Create a team | `POST /api/team` | Any authenticated user. |
| Rename a team | `PUT /api/team/:id` and `PATCH /api/team/:id` | Admin only. |
| Delete a team | `DELETE /api/team/:id` | Admin only. |

Both rename routes call the same update query with the name from the request.
The full update takes a request with a required name, and the partial update
takes a pointer to the name.

Creating a team returns the new team object in the response envelope. The
handler names the value `newTeamID`, but the service returns the whole team
record. Deleting a team returns the deleted team id.

See [HTTP API Surface and Access Levels](./api-surface.md) for the route
groups, and [Game Schedule, Scoring, and Season Reset](./schedule-and-games.md)
for the games that the team schedule read returns.
