---
type: architecture
title: Backend Layering and Repository Boundaries
description: Explains the router to handler to service to repository to sqlc call chain in the FCABL Go API, the responsibility of each layer, and how include-based reads and nullable partial updates work.
tags: [backend, architecture, go, layering, sqlc]
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-e4215624ffabea9a89116188
    resource: repo://backend/internal/handlers/game_handler.go
  - id: openwiki-source-83cdfa1c9d6020288d5983bc
    resource: repo://backend/internal/handlers/utils.go
  - id: openwiki-source-652888bb4627a42e93ad4898
    resource: repo://backend/internal/models/nullable.go
  - id: openwiki-source-55f231ef1988370466f6fad8
    resource: repo://backend/internal/repository/game_repository.go
  - id: openwiki-source-d7f5086cd36cab1d2250c04f
    resource: repo://backend/internal/repository/repo_utils.go
  - id: openwiki-source-cc37b4efb944d438403f923e
    resource: repo://backend/internal/repository/user_repository.go
  - id: openwiki-source-f10ff6b718c68163b5361fe9
    resource: repo://backend/internal/service/container.go
  - id: openwiki-source-7ef9577b87d77fb708aa1f0d
    resource: repo://backend/internal/service/game_service.go
  - id: openwiki-source-95219b448c121386c29f5591
    resource: repo://backend/internal/service/payment_service.go
  - id: openwiki-source-157db3ad3e952fb23ca2b6ca
    resource: repo://backend/internal/sqlc/queries/user.sql
  - id: openwiki-source-ab96a50b68625a53c14d5cea
    resource: repo://backend/router/router.go
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---

## The four layers

The FCABL API is a Go program built on Gin. The code follows one import direction
with no backward edges:

1. `router` builds the `gin.Engine` and attaches middleware and routes.
2. `internal/handlers` implements the HTTP endpoints.
3. `internal/service` holds the business rules behind interface types.
4. `internal/repository` wraps the sqlc-generated queries and converts rows into
   API response models.

The composition root in `backend/cmd/api/main.go` creates each layer once and
injects it downward. `internal/service/container.go` is the single place where
every repository is constructed and given to a service.

The router creates one handler per service and passes it the service interface,
so the handler depends on the interface and not on the concrete implementation.
`backend/router/router.go` builds handlers such as
`handlers.NewGameHandler(services.Game)`, and `backend/internal/handlers/game_handler.go`
stores that value in a `service.GameService` field.

## Handlers own HTTP concerns only

A handler binds the request, reads path and query parameters, chooses a status
code, and shapes the response envelope. `backend/internal/handlers/game_handler.go`
reads the `include` query parameter by splitting it on commas, parses the `teamId`
query parameter with the shared helper, calls the service, and returns
`{"data": ...}` on success or `{"error": "..."}` on failure.

Shared parameter parsing lives in `backend/internal/handlers/utils.go`. It offers
`getIntQueryParam`, `getIntPathParam`, and `getBoolQueryParam`. Each returns a
wrapped sentinel error so the caller can distinguish an empty parameter from a
value that is not a valid integer.

Two request models use a dedicated `pgtype.Timestamp` field instead of
`*time.Time`: `CreateGameWithoutScoreRequest` and `UpdateGameTimeRequest`. The
other game request models use pointers.

## Services are interfaces with real rules

Every service is an interface plus an unexported implementation. The interface
lives in the service package, and the constructor returns the interface type, so
callers depend on the interface.

Some services hold genuine business rules. `backend/internal/service/payment_service.go`
validates the payment status against the allowed set `completed`, `pending`, and
`failed`, rejects a non-positive amount, and rejects a checkout amount above the
user's remaining fee. `backend/internal/service/auth_service.go` checks password
strength, normalizes the email address, and refuses to reveal whether an address
exists during password reset.

Other services are thin pass-throughs. In `backend/internal/service/game_service.go`
the read methods call the repository directly, and `CreateBulkGames` loops over
the payload and calls `CreateGameWithoutScore` once per game. The real complexity
in those paths sits in the repository or in the handler.

## Repositories wrap sqlc and map rows

A repository owns the sqlc query calls, converts each row into a
`models.*Response` struct, and implements the `include=` composition feature.

`backend/internal/repository/game_repository.go` shows the composition pattern.
`ListGames` first selects the game rows, using the joined query when `teams` is
requested and the plain query otherwise. It then, when `stats` is requested,
runs a second query for the player stat rows and attaches each row to the home
side or the away side of the matching game by comparing the team id. The same
pattern appears in `ListGamesByTeamID` and `GetGame`.

The response models live in `backend/internal/models/response_models.go`. The
`GameResponse` type carries the game fields, the optional team names, and the
optional `HomeStats` and `AwayStats` slices.

## Partial updates and the three-state nullable

A partial update must distinguish three cases for one field: the key was absent,
the key was present with `null`, and the key was present with a value.

`backend/internal/models/nullable.go` defines `Nullable[T]` with a `Val` field
and a `Set` flag. Its `UnmarshalJSON` method runs only when the key is present,
so it sets `Set` to true and leaves `Val` at the zero value for an explicit
`null`.

`backend/internal/repository/repo_utils.go` converts that into pgtype values.
`toPgInt8Nullable` returns an invalid `pgtype.Int8` and the flag `false` when
the key was absent, which tells the caller to skip the column. It returns an
invalid value with the flag `true` when the key was explicitly null, which
means clear the column. It returns a valid value with the flag `true` for a
concrete value. The same file holds the other converters, such as `toText`,
`toPgInt4`, `toPgInt8`, and `toPgBool`.

`backend/internal/repository/user_repository.go` uses this rule in
`PartialUpdateUser`. When the team id is explicitly null, the repository first
runs the dedicated `ClearUserTeamID` query, because the `COALESCE` expression in
the dynamic update query would silently ignore a null argument. The other
fields go through the dynamic update query with `sqlc.narg` parameters.

## Where to make a change

- A new route belongs in `backend/router/router.go`, inside the group that
  matches the required access level.
- New request or response shapes belong in `backend/internal/models`.
- A new business rule belongs in the service that owns the domain.
- A new query belongs in `backend/internal/sqlc/queries`, and the generated
  code must be regenerated rather than edited by hand.

See [SQLc Query Layer and Regeneration Workflow](../data/sqlc-workflow.md) for
the regeneration rules, and [HTTP API Surface and Access Levels](../backend/api-surface.md)
for the route inventory.
