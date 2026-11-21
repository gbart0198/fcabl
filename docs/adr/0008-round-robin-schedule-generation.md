# 0008. Round-robin schedule generation

- Status: Accepted

## Constraints (league rules)

1. A day has at most `maxGamesPerDay` games. The default is 2, and it is capped at
   `floor(numberOfTeams / 2)`, the number of games that can run at once.
2. Each team plays at most once per day.
3. Each team plays exactly `N` games, where `N >= numberOfTeams - 1`.
4. Every pair of teams meets at least once.
5. A pair may not meet for the M-th time until every pair has met at least M−1 times.

## Decision

- **Rounds are generated with the circle method.**
  - Keep index 0 fixed and rotate the rest.
  - For an even number of teams, this gives n−1 conflict-free rounds of n/2 games that cover
    every pair exactly once (a 1-factorization).
  - For an odd number of teams, a dummy "bye" team is added and its games are dropped.
- **Cycles repeat until every team has `N` games.**
  - A pair is scheduled only if every pair has already met at least as many times as this pair
    (constraint 5).
  - A pair is skipped if either team already has `N` games.
- **Days are filled greedily.**
  - Each day takes up to `maxGamesPerDay` non-conflicting games from the queue, in order.
  - The circle-method order lets the greedy pass pack days efficiently.
- **Labels**: teams are labelled "Team 1…n" unless `teamNames` is supplied, and its length is
  validated.

## Known issue

The generator caps its iterations and can return a short schedule without any error. See
issue #26.

## Former comment locations

- `frontend/src/utils/round-robin.ts`
