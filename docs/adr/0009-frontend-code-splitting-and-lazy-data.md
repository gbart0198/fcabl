# 0009. Code-split rare routes and lazy-load heavy data

- Status: Accepted

## Decision

- **Public content routes stay in the entry bundle.**
  - These are the common landing and navigation targets.
  - Splitting them would add a serialized round trip before first paint.
  - Rarely needed routes are code-split in `App.tsx`.
- **`intl-tel-input` is imported dynamically by `PhoneInput`.** It is only needed once a phone
  input renders, so it must not sit in the initial bundle.
- **Per-game stats load lazily.**
  - The schedule fetches `GET /game?include=teams` without stats.
  - `GameStatsModal` fetches `GET /game/:id?include=teams,stats` when it opens.

## Former comment locations

- `frontend/src/App.tsx`
- `frontend/src/components/ui/PhoneInput.tsx`
- `frontend/src/api/games.ts`
- `frontend/src/components/schedule/GameStatsModal.tsx`
