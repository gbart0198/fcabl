---
type: "Reference"
title: "Admin console"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-3b00f3ae88e24c479997dbf3
    resource: repo://frontend/src/api/admin.ts
  - id: openwiki-source-7ac737132d648e02cdeaf3cf
    resource: repo://frontend/src/components/admin/EnterScoreModal.tsx
  - id: openwiki-source-d5fa83340615e75e5a512bac
    resource: repo://frontend/src/components/admin/GameManagementTab.tsx
  - id: openwiki-source-e8f0302ee7dc107a56042da0
    resource: repo://frontend/src/components/admin/TeamManagementTab.tsx
  - id: openwiki-source-b4e4186dff14f71f8e47d1b0
    resource: repo://frontend/src/components/schedule/GameStatsModal.tsx
  - id: openwiki-source-d9b938a71dcf361d8af30d3d
    resource: repo://frontend/src/pages/Admin.tsx
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The console

`frontend/src/pages/Admin.tsx` is the admin console. It reads the auth context
and waits for the auth loading flag to clear before it decides anything. The
access check needs three conditions at once: the loading flag is false, a
session exists, and the user is an admin.

That check is a display control only. The server applies the admin middleware
on every admin route, so a user who bypasses the browser still receives 403.

The console shows three stat cards above the tabs. The first counts the
registered accounts, the second counts the teams, and the third counts the
accounts whose fee remainder is zero, which are the accounts that are paid in
full.

The console has four tabs.

| Tab | Component |
| --- | --- |
| Games | `GameManagementTab` |
| Users | `UserManagementTab` |
| Teams | `TeamManagementTab` |
| Schedule Generation | `ScheduleManagementTab` |

## The game management tab

`frontend/src/components/admin/GameManagementTab.tsx` loads the full game list
with the teams and the stats included, so the tab can show the team names and
the player totals without extra requests.

The tab has several filters. One filters by the game status. One filters by
the team, and it keeps a game when the team plays at home or away. One filters
by the game type, and it keeps the playoff games or the regular games. One
sorts by the game time in either direction. The search field matches the
lower-cased search text against the home team name and the away team name.

The filtered list is paginated, and the page resets to the first page whenever
a filter changes.

Each row shows the game time, the two teams, the scores, and a status label.
Two helper functions map the status value to the label and to the colour, so
the status rendering is consistent across the list.

The tab opens three dialogs.

- The add game modal picks a home team, an away team, a date, and a time from
  a fixed list of time slots. It refuses to submit the same team on both
  sides. It has a playoff checkbox and an option to add another game right
  after a successful save.
- The edit game modal changes an existing game.
- The score entry modal records the player scores.

## The score entry modal

`frontend/src/components/admin/EnterScoreModal.tsx` is the most involved
component in the admin area.

On mount it loads four things at once. It fetches the game with the stats, it
fetches the list of all users, and it fetches the roster of the home team and
the roster of the away team.

The modal then builds one entry list per side. `applyRosterAndStats` starts
from the roster, and it attaches the existing stat row to the matching player.
A stat row whose user is not on the roster becomes a fill-in entry, so a
substitute who already has a scoring row keeps that row.

Both lists are sorted by the jersey number, and by name when the jersey number
is missing.

The total for each side is the sum of the scores in that list. The modal
shows the two totals under the two player tables.

A user can be added to a side with the fill-in control. The dropdown lists
every account that is not already on that side, sorted by name. The added
entry is marked as a fill-in entry.

## Saving the scores

The save builds two kinds of writes and sends them together.

For each player entry, the modal picks one of three actions.

- An entry that already has a detail row and now has a score of zero or less
  causes the detail row to be deleted.
- An entry with an existing detail row and a changed score causes the detail
  score to be updated.
- An entry without a detail row and a score above zero causes a new detail row
  to be created.

An entry with an existing detail row and an unchanged score is skipped.

The modal then updates the game itself. It sends the full game payload with the
home score and the away score set to the two computed totals, and it always
sets the status to `completed`.

The game update and all the detail writes run at the same time through a
promise list. A failure in any of them shows an error toast, and the modal
stays open so the admin can correct the values and try again.

## The user and team management tabs

`frontend/src/components/admin/UserManagementTab.tsx` loads the list of all
accounts. For a selected account it loads the payment history of that account.
Both calls need the admin role.

`frontend/src/components/admin/TeamManagementTab.tsx` loads the teams with
their players, and it also loads the list of accounts. It renames a team
through the team update endpoint, and it assigns a player to a team or
changes the jersey number through the user partial update endpoint. The comment
in `frontend/src/api/admin.ts` records that there is no separate player
resource, because a player is a user record.

## The public stats modal

`frontend/src/components/schedule/GameStatsModal.tsx` shows the player stats
for one game. It loads the game with the stats when it opens, and it skips the
request for a game that is not completed. The same modal is used in the public
schedule and in the admin console.

See [Game Schedule, Scoring, and Season Reset](../backend/schedule-and-games.md)
for the endpoints behind these screens, and
[Authorization Model and Ownership Checks](../backend/authorization-model.md)
for the server-side role check.
