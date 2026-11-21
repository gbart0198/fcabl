# 0007. Group games by local date and rank teams by fixed tiebreakers

- Status: Accepted

## Decision

- **Games are grouped by the viewer's local date.**
  - `getLocalDateKey` files a game under its calendar day in the viewer's timezone, not the UTC
    day.
  - An 8pm Eastern game is already past midnight UTC, so a UTC key would put it under the
    following day.
- **Team stats**
  - Only completed games that the team played in count.
  - Ties count toward the scoring averages but are neither wins nor losses, which matches how
    the league records standings.
- **Standings order**
  1. Record.
  2. Head-to-head differential: +1 for each win by team A over team B, −1 for each win by
     team B. Incomplete games are ignored.
  3. Total points scored.
  4. Fewest points allowed.

  Ranks are 1-based and dense across all teams.

## Former comment locations

- `frontend/src/utils/schedule.ts`
- `frontend/src/utils/standings.ts`
