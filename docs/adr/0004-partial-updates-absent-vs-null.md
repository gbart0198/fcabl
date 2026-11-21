# 0004. Request bodies distinguish an absent key from an explicit null

- Status: Accepted

## Context

PATCH endpoints need to tell three cases apart: "don't touch this column", "clear this column"
and "set this column". `encoding/json` maps both an absent key and `null` to the zero value.

## Decision

- **`models.Nullable[T]` wraps optional fields.**
  - `UnmarshalJSON` only runs when the key is present, so `Set` is true whenever the key was
    sent.

  | `Set` | `Val` | Meaning |
  |-------|-------|---------|
  | false | — | Key absent: skip the column |
  | true | zero | Explicit `null`: clear the column |
  | true | non-zero | Concrete value: set the column |

- **Repository helpers follow the same rules.**
  - The `Nullable` conversion helpers in `repo_utils.go` turn absent into "skip" and null into
    "clear".
  - `toPgBool` turns a nil pointer into an invalid `pgtype.Bool`, so the column keeps its value.
  - `UpdateUserDynamic` uses `COALESCE`, which silently ignores a NULL argument. An explicit
    `teamId: null` therefore runs a dedicated clear-team query.
- **Game creation probes for score keys.**
  - It looks for the score keys before choosing between the scored and scoreless insert.
  - A body that contains score keys must never fall through to the scoreless insert, because
    that would silently drop the scores.
  - The probe checks for the presence of the keys, not their values, so an explicit `null`
    score counts as a score and is rejected.

## Former comment locations

- `backend/internal/models/nullable.go`
- `backend/internal/repository/repo_utils.go`
- `backend/internal/repository/user_repository.go`
- `backend/internal/handlers/game_handler.go`
