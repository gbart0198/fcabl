---
type: "Reference"
title: "Database schema"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-609718d8cfb52ae4718722f6
    resource: repo://backend/Dockerfile.db
  - id: openwiki-source-d9b4096f8ef9e7bdc1469cd4
    resource: repo://backend/Dockerfile.db.template
  - id: openwiki-source-6e27070f61614b8698cf68e5
    resource: repo://backend/internal/sqlc/schema/001_initial_schema.sql
  - id: openwiki-source-0b07b36330b0b3f203bb9d1a
    resource: repo://backend/internal/sqlc/schema/004_google_oauth.sql
  - id: openwiki-source-e781444a66536be65c888540
    resource: repo://backend/internal/sqlc/schema/005_refresh_token.sql
  - id: openwiki-source-3a17101af8333bad2190c2df
    resource: repo://backend/internal/sqlc/schema/006_games_historical.sql
  - id: openwiki-source-ba1e244c7e1b430d14d57e00
    resource: repo://backend/internal/sqlc/schema/007_email_verification.sql
  - id: openwiki-source-8ff352a1ea6baee2b6fb0919
    resource: repo://backend/internal/sqlc/schema/008_fix_refresh_token_next_token_id.sql
  - id: openwiki-source-a56caa6d66154ea606b9ab6e
    resource: repo://backend/internal/sqlc/schema/009_payments_tax.sql
  - id: openwiki-source-84acf8e83489a84c64ce7317
    resource: repo://backend/internal/sqlc/schema/010_allow_fill_in_game_details.sql
  - id: openwiki-source-524ead5bea5b57d2b378addb
    resource: repo://backend/seed-if-dev.sh
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The tables

The schema lives in `backend/internal/sqlc/schema/`. The first migration
creates the core tables, and the later migrations add features.

### teams

The league competitors. The table has a bigserial primary key, a unique name,
and the created and updated timestamps.

### users

The accounts and the players in one table. The columns are the primary key, a
unique email, a unique phone number, the password hash, the first name, the
last name, the role, the fee remainder, the jersey number, the team id, the
Google id, the email verified flag, and the timestamps.

Three constraints matter. The role check constraint allows only `player` and
`admin`. The email and the phone number are unique. The team id is a foreign
key to the teams table with `ON DELETE SET NULL`.

Migration `004_google_oauth.sql` makes the password hash and the phone number
nullable, and it adds the nullable unique Google id column. The comment in
that file explains that Postgres treats null values as distinct in a unique
constraint, so the phone number stays unique for the rows that have one.

### payments

The payment records. The table has the primary key, the user id with `ON
DELETE CASCADE`, a unique transaction id, the amount, the status, and the
payment date. The status check constraint allows only `completed`, `pending`,
and `failed`. Migration `009_payments_tax.sql` adds the tax column with a
default of zero.

### games

The schedule. The table has the primary key, the home and away team ids, both
scores, the game time, the timestamps, the status, and the playoff flag. Both
team ids are foreign keys with `ON DELETE CASCADE`. The status check
constraint allows only `scheduled`, `in_progress`, and `completed`. Another
constraint forbids the same team on both sides.

### game_details

The per-player scoring rows. The table has the primary key, the game id, the
user id, and the score. Both foreign keys cascade on delete. The unique
constraint uses the `UNIQUE NULLS NOT DISTINCT` form on the pair of game id
and user id.

Migration `003_validate_game_details.sql` adds a check constraint that calls a
database function to confirm that the player's team played in the game.
Migration `010_allow_fill_in_game_details.sql` drops that constraint, because
a fill-in player may come from another team.

### refresh_token

The session chain. The table has the primary key, the user id with `ON
DELETE CASCADE`, the token hash, the valid flag, the link to the next token,
the expiry, and the timestamps. The `next_token_id` column is a self
reference with `ON DELETE SET NULL`.

Migration `008_fix_refresh_token_next_token_id.sql` drops the default on that
column, clears the rows where the link pointed at itself, and adds the foreign
key only when it is missing.

### password_reset_tokens

The reset requests. The table has the primary key, the user id with `ON
DELETE CASCADE`, the unique token, the expiry, the used flag, and the created
timestamp. Two indexes cover the token and the user id.

### email_verification_tokens

The verification requests. The table has the primary key, the user id with
`ON DELETE CASCADE`, the unique token hash, the expiry, the created
timestamp, and the valid flag. Migration `007_email_verification.sql` adds
this table and the `email_verified` column on the users table.

### games_history

The season archive. The table has the same shape as the games table, but the
team ids are plain columns without foreign keys, and the status column has no
check constraint. It receives a copy of every game row when a schedule is
backed up.

## The migration order

The file name prefix gives the execution order. The files run from 001 to
011, and each file builds on the previous one. The schema directory is also
the source of truth for sqlc, so the files must stay valid SQL for the
generator.

There is no migration runner in the application. The schema is applied by the
database image at startup.

## How a fresh database is created

`backend/Dockerfile.db` builds the PostgreSQL image. It copies each schema
file by name into `/docker-entrypoint-initdb.d` with a numeric prefix, and it
copies the seed script and the seed data.

The copy list is explicit. There is no glob, so a new schema file must be
added to `backend/Dockerfile.db` and to `backend/Dockerfile.db.template` by
hand. A file that is missing from the list never runs.

The Postgres image runs the scripts in the init directory only when it
initializes an empty data directory. A database with an existing volume keeps
the old schema. A schema change therefore needs the volume to be recreated,
which means removing the volume before starting the database again.

## The development seed

`backend/seed-if-dev.sh` runs as the last init script. It checks the `APP_ENV`
value and loads `backend/seed_data.sql` only when the value is `dev`. In every
other environment the script exits without loading anything.

The seed file holds the league teams, the accounts, the games, and the game
details for a sample season.

See [SQLc Query Layer and Regeneration Workflow](./sqlc-workflow.md) for how
the schema drives the generated Go code, and
[Deployment, Configuration, and Secrets](../operations/deployment-and-configuration.md)
for the compose procedure.
