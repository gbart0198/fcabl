---
type: api-reference
title: HTTP API Surface and Access Levels
description: Catalogue of every FCABL API route with its method, path, handler, and required access level, plus the shared response envelope, status code, and rate limit conventions.
tags: [backend, api, routing, security, reference]
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-6135e267cf1cfb55947eb594
    resource: repo://backend/internal/handlers/game_detail_handler.go
  - id: openwiki-source-e4215624ffabea9a89116188
    resource: repo://backend/internal/handlers/game_handler.go
  - id: openwiki-source-5ec438f4cd8d44dc979c9e59
    resource: repo://backend/internal/handlers/payment_handler.go
  - id: openwiki-source-a15b8ae6d53375cc03614e9f
    resource: repo://backend/internal/handlers/team_handler.go
  - id: openwiki-source-9afd8a053fcf7d39beaf3f10
    resource: repo://backend/internal/handlers/user_handler.go
  - id: openwiki-source-4e319a7dc64e0654fdabcea6
    resource: repo://backend/internal/middleware/rate_limiter.go
  - id: openwiki-source-ab96a50b68625a53c14d5cea
    resource: repo://backend/router/router.go
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---

## The base path and the access levels

Every route in the FCABL API lives under `/api`. The router divides the routes
into four groups. Each group adds one more requirement than the group before
it.

| Group | Requirement |
| --- | --- |
| Public | No session. |
| Protected | A valid session cookie. |
| Authorized user | A valid session and the ownership check. |
| Admin | A valid session and the admin role. |

The groups are declared in `backend/router/router.go`. The protected group adds
the auth middleware, the authorized user group adds the ownership middleware on
top of it, and the admin group is a subgroup of the protected group with the
admin middleware added.

## Public routes

These routes answer without a session.

| Method | Path | Handler |
| --- | --- | --- |
| GET | `/api/ping` | inline health check |
| GET | `/api/game` | `GameHandler.ListGames` |
| GET | `/api/game/:id` | `GameHandler.GetGame` |
| GET | `/api/team` | `TeamHandler.ListTeams` |
| GET | `/api/team/:id` | `TeamHandler.GetTeam` |
| GET | `/api/team/:id/schedule` | `TeamHandler.GetTeamSchedule` |
| GET | `/api/team/:id/roster` | `TeamHandler.GetTeamRoster` |
| GET | `/api/team/:id/stats` | `TeamHandler.GetTeamStats` |
| GET | `/api/game-detail` | `GameDetailHandler.ListGameDetails` |
| POST | `/api/auth/register` | `AuthHandler.Register` |
| POST | `/api/auth/login` | `AuthHandler.Login` |
| POST | `/api/auth/verify` | `AuthHandler.VerifyToken` |
| POST | `/api/auth/verify-email` | `AuthHandler.VerifyEmail` |
| POST | `/api/auth/logout` | `AuthHandler.Logout` |
| POST | `/api/auth/refresh` | `AuthHandler.RefreshAccessToken` |
| POST | `/api/auth/password-reset/request` | `AuthHandler.RequestPasswordReset` |
| POST | `/api/auth/password-reset/confirm` | `AuthHandler.ResetPassword` |
| GET | `/api/auth/google` | `AuthHandler.GoogleOAuthRedirect` |
| GET | `/api/auth/google/callback` | `AuthHandler.GoogleOAuthCallback` |
| POST | `/api/payment/webhook/stripe` | `PaymentHandler.StripeWebhook` |

The Stripe webhook route is public because Stripe calls it from outside the
application without a session. The route authenticates the caller with the
Stripe signature header instead of a cookie. The handler passes the raw payload
and the signature to the service, which verifies the signature against the
configured webhook secret.

Two public routes look like session routes but are not. The email verification
route is public because the user may click the link before the session starts.
The token refresh route is public because the access token has already expired
when the client calls it.

## Protected routes

These routes require a valid session cookie.

| Method | Path | Handler |
| --- | --- | --- |
| POST | `/api/auth/resend-verification` | `AuthHandler.ResendVerification` |
| POST | `/api/payment/checkout-session` | `PaymentHandler.CreateCheckoutSession` |

## Authorized user routes

These routes require a valid session and pass the ownership check, so an admin
may act on any account and a regular user only on their own.

| Method | Path | Handler |
| --- | --- | --- |
| GET | `/api/user/:id` | `UserHandler.GetUser` |
| PATCH | `/api/user/:id` | `UserHandler.PartialUpdateUser` |

## Admin routes

These routes require a valid session and the admin role.

| Method | Path | Handler |
| --- | --- | --- |
| GET | `/api/user` | `UserHandler.ListUsers` |
| POST | `/api/user` | `UserHandler.CreateUser` |
| PUT | `/api/user/:id` | `UserHandler.UpdateUser` |
| DELETE | `/api/user/:id` | `UserHandler.DeleteUser` |
| POST | `/api/game` | `GameHandler.CreateGame` |
| PUT | `/api/game/:id` | `GameHandler.UpdateGame` |
| PATCH | `/api/game/:id` | `GameHandler.PartialUpdateGame` |
| DELETE | `/api/game/:id` | `GameHandler.DeleteGame` |
| POST | `/api/game/backup` | `GameHandler.BackupGames` |
| POST | `/api/game/reset` | `GameHandler.BackupAndDeleteGames` |
| POST | `/api/game/bulk` | `GameHandler.CreateBulkGames` |
| DELETE | `/api/game/all` | `GameHandler.DeleteAllGames` |
| DELETE | `/api/team/:id` | `TeamHandler.DeleteTeam` |
| PUT | `/api/team/:id` | `TeamHandler.UpdateTeam` |
| PATCH | `/api/team/:id` | `TeamHandler.PartialUpdateTeam` |
| GET | `/api/payment` | `PaymentHandler.ListPayments` |
| POST | `/api/payment` | `PaymentHandler.CreatePayment` |
| PUT | `/api/payment/:id` | `PaymentHandler.UpdatePaymentStatus` |
| DELETE | `/api/payment/:id` | `PaymentHandler.DeletePayment` |
| POST | `/api/game-detail` | `GameDetailHandler.CreateGameDetail` |
| PATCH | `/api/game-detail/:id` | `GameDetailHandler.UpdateGameDetailsScore` |
| DELETE | `/api/game-detail/:id` | `GameDetailHandler.DeleteGameDetailByID` |
| DELETE | `/api/game-detail` | `GameDetailHandler.DeleteGameDetails` |

One route sits in the protected group without the admin role. Any authenticated
user may create a team with `POST /api/team`.

## Response conventions

Successful responses use a `data` envelope. Failures use an `error` envelope
with a short message.

- `200 OK` returns the result in the `data` field, or a `message` field for
  the operations that only report success.
- `201 Created` returns the new identifier in the `data` field.
- `204 No Content` returns an empty body for updates that have nothing to
  return, such as the game update, the team update, the user update, and the
  game detail score update.
- `400 Bad Request` reports a malformed body or an invalid identifier.
- `401 Unauthorized` reports a missing or invalid session.
- `403 Forbidden` reports a failed role or ownership check.
- `404 Not Found` reports a missing record.
- `409 Conflict` reports an already verified email on the resend path.
- `429 Too Many Requests` reports a rate limit or the resend cooldown.
- `500 Internal Server Error` reports a failed read or write.

## Query parameters

Several reads accept an `include` query parameter with a comma separated list.
The game reads accept `teams` and `stats`. The team read accepts `players`. The
game detail read accepts `player`.

The game list also accepts a `teamId` parameter to filter by team. The game
detail read accepts `gameId`, `teamId`, or `userId`, and it uses the first one
that is present. The game detail delete accepts `gameId` and `userId`, and it
requires at least one of them.

The payment list accepts `id`, `transactionId`, `userId`, or `status`, and it
uses the first one that is present.

## Rate limits

The router creates one limiter per sensitive endpoint. Each limiter is a token
bucket per client IP.

| Endpoint | Limit |
| --- | --- |
| `POST /api/auth/login` | 5 requests per 5 minutes |
| `POST /api/auth/register` | 3 requests per 3 minutes |
| `POST /api/auth/password-reset/request` | 3 requests per 3 minutes |
| `POST /api/auth/resend-verification` | 3 requests per 3 minutes |
| `POST /api/payment/webhook/stripe` | 10 requests per second |

An exceeded limit returns `429` with the message `Too many requests. Please try
again later.`

See [Authorization Model and Ownership Checks](./authorization-model.md) for the
role and ownership rules, and
[Authentication, Cookies, and Session Lifecycle](./authentication-and-sessions.md)
for how the session cookie is issued and refreshed.
