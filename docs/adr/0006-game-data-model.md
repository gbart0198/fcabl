# 0006. Players are users, fill-ins may score, playoff flag, money in cents

- Status: Accepted

## Decision

- **Players are users.**
  - There is no `/player` resource. A player is a `User` with `team_id` and `jersey_number`.
  - Team and jersey assignment go through `PATCH /user/:id`, which is open to the user
    themselves or to an admin.
  - Fee amounts are set when the account is created, not by that endpoint. See issue #27.
- **Fill-in players may score.**
  - Schema `003` originally only allowed `game_details` rows for users whose team played in
    the game.
  - Migration `00011` drops that constraint (`user_team_must_play_in_game`), so a fill-in from
    another team can have stats recorded.
- **The playoff flag lives on the game.**
  - `is_playoff` is stored on the game row, so the schedule can mark playoff games.
  - Backing up a schedule copies the flag into the history table.
- **Money is in cents.** For example, `amount` 5000 is $50.00.

## Former comment locations

- `frontend/src/api/admin.ts`
- `frontend/src/types/index.ts`
- `backend/internal/sqlc/schema/003_validate_game_details.sql`
- `backend/migrations/00011_*`
- `backend/migrations/00012_*`
