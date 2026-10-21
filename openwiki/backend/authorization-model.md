---
type: "Reference"
title: "Authorization model"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-3566ec3ec499eb969f464a9d
    resource: repo://backend/internal/handlers/auth_handler.go
  - id: openwiki-source-5ec438f4cd8d44dc979c9e59
    resource: repo://backend/internal/handlers/payment_handler.go
  - id: openwiki-source-aabda76b86e2a57053643c0f
    resource: repo://backend/internal/middleware/auth.go
  - id: openwiki-source-6e27070f61614b8698cf68e5
    resource: repo://backend/internal/sqlc/schema/001_initial_schema.sql
  - id: openwiki-source-ab96a50b68625a53c14d5cea
    resource: repo://backend/router/router.go
  - id: openwiki-source-454c9bcdde0b77b35e0fc994
    resource: repo://frontend/src/App.tsx
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The three gates

`backend/internal/middleware/auth.go` holds three Gin middlewares. The router
combines them into the route groups.

`AuthMiddleware` runs first on the protected group. It reads the `auth_token`
cookie, validates it, and copies the user id, the email, and the role into the
Gin context. A missing cookie answers 401, and an invalid token answers 401.

`AdminMiddleware` runs on the admin group. It reads the `userRole` value from
the context and compares it with the exact string `admin`. A missing role or
any other role answers 403. The comparison is an exact string match, so the
role `Admin` or `ADMIN` would not pass.

`UserMiddleware` runs on the authorized user group. It reads the caller id and
the role from the context and compares the caller with the target id in the
path.

## The order of the gates

The router builds the groups so that the checks stack in a fixed order.

- The protected group adds the auth middleware. Every route below it needs a
  valid session.
- The authorized user group is a subgroup of the protected group and adds the
  ownership middleware. It therefore checks the session first and the ownership
  second.
- The admin group is a subgroup of the protected group and adds the admin
  middleware. The admin group does not use the ownership middleware.
- The protected team group holds the team create route. It needs a session but
  no role.

## The ownership rule

`UserMiddleware` applies the following rules.

1. A missing caller id or a missing role in the context answers 403.
2. A caller id that is not an integer answers 500, because that state means the
   token carried a value of the wrong type.
3. A target id that is not a valid integer answers 400.
4. An admin passes for any target id.
5. A non-admin passes only when the target id equals the caller id. Any other
   target answers 403.
6. A route without an id parameter passes, because there is nothing to own.

The ownership check is a path-parameter check. It protects the two routes under
`/api/user/:id`.

## The role values in the database

The role comes from the database, not from the request body. The initial
schema declares a check constraint that allows only the values `player` and
`admin`. The registration path always creates a user with the role `player`,
and the Google sign-in path creates an OAuth user with the role `player` too.

## Checks inside handlers

Some authorization decisions do not fit a middleware, because they need data
that only the handler has. Two handlers show this.

`backend/internal/handlers/auth_handler.go` handles the resend verification
route. It reads the caller id and the caller role from the context, then it
compares them with the user id and the email in the request body. A non-admin
may only resend for their own account. The handler then loads the user and
compares the stored email with the requested email, so a mismatch answers 403.
An already verified user answers 409, and a resend inside the cooldown answers
429.

`backend/internal/handlers/payment_handler.go` handles the checkout session
route. It never trusts an id from the request body. It reads the caller id from
the context and uses that id for the checkout session, so a user can only create
a checkout session for their own account.

## The frontend admin gate is only a display control

The frontend also checks the role. `frontend/src/App.tsx` renders the admin
page only when the session exists and the user is an admin, and it redirects to
the home path otherwise.

That check is a user interface control. The browser can be bypassed, so the
real control is the admin middleware on the server. Every admin route answers
403 for a non-admin regardless of what the browser shows.

See [Authentication, Cookies, and Session Lifecycle](./authentication-and-sessions.md)
for how the role reaches the context, and
[HTTP API Surface and Access Levels](./api-surface.md) for the route groups.
