---
type: "Reference"
title: "Schedule generation"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-bc1edfc84af7b18f447483a5
    resource: repo://frontend/src/components/admin/ScheduleManagementTab.tsx
  - id: openwiki-source-929e4986b536c6e9b3d23949
    resource: repo://frontend/src/utils/round-robin.ts
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The generator

`frontend/src/utils/round-robin.ts` holds the schedule generator. The function
is exported under the name `generateSchedule`. It takes the number of teams,
the number of games per team, the optional team names, and the optional
maximum number of games per day.

The generator runs entirely in the browser. The admin console calls it, shows
the result as a preview, and only then sends the games to the server.

## The constraints

The generator enforces five constraints.

1. Every team plays every other team at least once.
2. No team plays twice on the same day.
3. A day holds at most the requested number of games.
4. Each team reaches the requested number of games.
5. No pair plays its M-th game before every other pair has reached M-1 games.

The fifth constraint keeps the schedule balanced across the whole league
instead of repeating a few matchups early.

## The validation rules

The generator throws an error when the input cannot satisfy the constraints.

- Fewer than two teams is an error.
- A games-per-team value below the number of teams minus one is an error,
  because the league could not meet the first constraint.
- A daily maximum below one is an error.
- A daily maximum above the floor of the number of teams divided by two is an
  error, because only that many games can run at the same time.
- A team names list whose length does not match the number of teams is an
  error.

When the caller does not pass a daily maximum, the generator uses two, capped
by the same simultaneous-game ceiling.

## The circle method

The generator builds the rounds with the circle method.

For an even number of teams, the list of teams is used as it is. For an odd
number, a placeholder team named `BYE` is added, so the list always has an
even length. The number of rounds in one cycle is the length of that list
minus one.

Each round pairs the first team in the list with the last one, the second with
the second to last, and so on. A pair that involves the bye is skipped. After
each round, the last team moves to the second position, and the rest of the
list shifts. One position stays fixed.

One cycle therefore covers every pair exactly once.

## The rounds and the balance rule

The generator repeats the cycles until every team has the requested number of
games.

It tracks two values for each pair: the number of times the pair has played,
and the number of games each team has been given. It also tracks the smallest
number of plays over all pairs.

Before it schedules a matchup, it compares the number of plays of that pair
with the smallest number of plays over all pairs. When the pair is ahead, the
matchup is skipped for this round. The rule is what stops one pair from
repeating before the rest of the league has caught up.

A safety check breaks the loop if it runs far past the number of rounds that
the request needs.

## The day assignment

After the round phase, the generator holds a queue of the matchups and assigns
them to days.

It walks the queue from the start. For each day it takes matchups until the
day holds the daily maximum. It skips a matchup when one of its teams already
plays that day, so no team appears twice in a day.

The result is a map from a day label to the list of matchups for that day.

## Turning the plan into game records

`frontend/src/components/admin/ScheduleManagementTab.tsx` converts the plan
into the payloads that the API expects.

The tab validates the form before it calls the generator. The games-per-team
value must be at least the number of teams minus one, the daily maximum must
not exceed the floor of the number of teams divided by two, and the start date
and the start time are required.

The conversion then works through the days in order.

- The matchup string is split on the separator, and the two parts become the
  home name and the away name.
- The names are mapped to team ids with a map built from the team list.
- The days are spaced one week apart, so day one falls on the start date and
  day two falls seven days later.
- The game time on a day is the start time plus one hour for each game slot on
  that day. The first game starts at the chosen time, the second one an hour
  later, and so on.

The result is a list of game payloads, each with the home team id, the away
team id, and the game time.

## The save sequence

The tab shows the generated games as a preview before it saves anything. The
admin confirms, and then the tab calls two endpoints in order.

1. It posts to the reset endpoint, which backs up the current schedule and
   clears the live table.
2. It posts the game list to the bulk endpoint, which creates the games.

The order matters. The backup happens first so the old schedule is not lost.
The consequence of that order is that a failure in the second call leaves the
schedule empty, and the previous season is only in the history table.

See [Game Schedule, Scoring, and Season Reset](../backend/schedule-and-games.md)
for the endpoints, and
[Admin Console, Score Entry, and Team Management](./admin-console.md) for the
console that hosts the tab.
