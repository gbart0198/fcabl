---
type: "Reference"
title: "Sqlc workflow"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-1f7f673903127d3ac908259f
    resource: repo://backend/internal/repository/db.go
  - id: openwiki-source-55f231ef1988370466f6fad8
    resource: repo://backend/internal/repository/game_repository.go
  - id: openwiki-source-752ac24208deaf0e012f0c8e
    resource: repo://backend/internal/repository/games.sql.go
  - id: openwiki-source-8f18c2962f0c7722f52c8d20
    resource: repo://backend/internal/repository/models.go
  - id: openwiki-source-27be25bcb591c88e1dce59db
    resource: repo://backend/internal/sqlc/queries/games.sql
  - id: openwiki-source-157db3ad3e952fb23ca2b6ca
    resource: repo://backend/internal/sqlc/queries/user.sql
  - id: openwiki-source-25548e431375b382d04eeca8
    resource: repo://backend/sqlc.yaml
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The configuration

`backend/sqlc.yaml` holds the whole setup. It points at the query directory
`./internal/sqlc/queries/` and the schema directory `./internal/sqlc/schema/`,
and it generates into `./internal/repository` with the package name
`repository`.

Four generation options shape the output.

- The SQL package is `pgx/v5`.
- Empty slices are emitted, so a query with no rows returns an empty slice
  instead of a nil slice.
- JSON tags are emitted in camel case, so the generated row structs match the
  JSON style of the API models.
- The SQL statement is emitted as a comment above each method.

The generator version is recorded in the header of every generated file.

## The query convention

Each SQL file in the query directory holds a list of named queries. A query
starts with a comment line that carries its name and its result kind:

```sql
-- name: CreateGameWithoutScore :one
-- name: ListGames :many
-- name: DeleteGame :exec
```

The name becomes the method name on the `Queries` struct, and the result kind
decides the Go signature. A `:one` query returns one row and an error. A `:many`
query returns a slice. An `:exec` query returns only an error.

The query file name becomes the generated file name. The queries for the games
live in `games.sql`, and the generator writes `internal/repository/games.sql.go`.

## The parameter helpers

A query that uses numbered placeholders gets a generated parameter struct with
one field per placeholder. A query that uses named arguments gets a struct
with the named fields.

Two helpers control whether a parameter is required.

`sqlc.arg` makes the parameter required. The generated field is a plain Go
type without a validity flag.

`sqlc.narg` makes the parameter optional. The generated field is a pgtype
wrapper, so the generated code can tell "not supplied" from "supplied with the
zero value".

The dynamic update query for a game uses `sqlc.narg` on every field and
wraps each one in `COALESCE`. That combination is what makes a partial update
keep the existing value for a field that the request did not carry.

The dynamic update query for a user uses the same pattern for the names, the
phone number, the team id, and the jersey number.

## The generated files

The generator writes three kinds of file into `internal/repository`.

`db.go` holds the `DBTX` interface, the `New` constructor, the `Queries`
struct, and a `WithTx` helper that returns a copy of the queries bound to a
transaction. The `DBTX` interface is what lets the tests pass a fake instead
of a real pool.

`models.go` holds one struct per table and one struct per row shape that the
queries return. A query with a join returns a row struct with a name that
describes the join, such as `ListGamesWithTeamsRow`.

One file per query file holds the query constants and the methods.

Every generated file starts with a header that says the file was generated and
must not be edited.

## The manual wrappers

The manual repository files live in the same package as the generated ones.
They hold the interface, the constructor, the row-to-model conversion, and the
composition logic such as the include-based reads. The generated code never
knows about the API models.

## The change workflow

A change to the data layer follows these steps.

1. Edit the SQL in `backend/internal/sqlc/queries/`. If the change needs a new
   column or a new table, add a migration in `backend/internal/sqlc/schema/`
   with the next number in the sequence.
2. Run `sqlc generate`. The generator rewrites the files in
   `backend/internal/repository`.
3. Update the manual repository wrapper when the generated signature changed,
   and update the service and the handler when the repository interface
   changed.
4. Add the new schema file to `backend/Dockerfile.db` and to
   `backend/Dockerfile.db.template`, because the copy list has no glob.

Never edit a generated file by hand. A later `sqlc generate` removes the
change, and the change may already have been expressed in the SQL.

See [Database Schema and Migrations](./database-schema.md) for the schema
files, and
[Backend Layering and Repository Boundaries](../architecture/backend-layering.md)
for where the manual wrappers sit in the request path.
