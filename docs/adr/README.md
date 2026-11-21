# Architecture Decision Records

Non-obvious decisions about this codebase live here, not in code comments
(see [0001](0001-no-code-comments.md)). Each record says what was decided,
why, and what it costs.

| # | Decision |
|---|----------|
| [0001](0001-no-code-comments.md) | Code comments are banned; decisions go in ADRs |
| [0002](0002-database-migrations.md) | Goose migrations on top of a frozen initdb snapshot |
| [0003](0003-structured-logging-and-redaction.md) | Structured logging, logged once at the boundary, redacted by default |
| [0004](0004-partial-updates-absent-vs-null.md) | Request bodies distinguish an absent key from an explicit null |
| [0005](0005-authentication-and-sessions.md) | Cookie sessions, anti-enumeration and Google sign-in |
| [0006](0006-game-data-model.md) | Players are users, fill-ins may score, playoff flag, money in cents |
| [0007](0007-schedule-grouping-and-standings.md) | Group games by local date and rank teams by fixed tiebreakers |
| [0008](0008-round-robin-schedule-generation.md) | Round-robin schedule generation |
| [0009](0009-frontend-code-splitting-and-lazy-data.md) | Code-split rare routes and lazy-load heavy data |
| [0010](0010-frontend-rendering-constraints.md) | Toast store identity and global admin-modal styles |
| [0011](0011-dev-proxy-strips-origin.md) | The Vite dev proxy strips the browser Origin |
| [0012](0012-pull-based-deployment.md) | CI builds images and the VPS only pulls them |

New ADR: copy the shape of an existing one, take the next number, and add a row above.
