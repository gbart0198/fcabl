---
type: "Reference"
title: "Authentication and sessions"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-c2cd3409d6601c4822f851c3
    resource: repo://backend/internal/auth/jwt.go
  - id: openwiki-source-102c5cd0130686bd751d07af
    resource: repo://backend/internal/auth/password.go
  - id: openwiki-source-3566ec3ec499eb969f464a9d
    resource: repo://backend/internal/handlers/auth_handler.go
  - id: openwiki-source-aabda76b86e2a57053643c0f
    resource: repo://backend/internal/middleware/auth.go
  - id: openwiki-source-92c6665ae304344a29804ed9
    resource: repo://backend/internal/service/auth_service.go
  - id: openwiki-source-9db2f59d9142ac4a4a1d6d4f
    resource: repo://backend/internal/sqlc/queries/refresh_token.sql
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## Two tokens, two cookies

A session in FCABL uses two tokens. The access token is a signed JWT with a
short lifetime. The refresh token is an opaque random string with a long
lifetime. Each token travels in its own HTTP-only cookie.

| Cookie | Path | Content | Lifetime |
| --- | --- | --- | --- |
| `auth_token` | `/` | The signed JWT. | The JWT expiration in minutes. |
| `refresh_token` | `/api/auth` | The opaque refresh token. | The refresh expiration in days. |

The path scopes keep the refresh token away from most routes. The browser only
sends it back to the auth endpoints.

`backend/internal/handlers/auth_handler.go` sets both cookies with the
`HttpOnly` flag, the `SameSite` strict mode, and a `Secure` flag that follows
the `SECURE_COOKIES` configuration value. The `Secure` flag must stay off for
local development over plain HTTP, because the browser then drops the cookies.

## The access token

`backend/internal/auth/jwt.go` builds the access token. The claims carry the
user id, the email, and the role. The token is signed with HMAC SHA-256 and
carries the issued-at, not-before, and expires-at times.

The validator accepts only HMAC signing methods. It rejects a token that was
signed with another algorithm, which stops an algorithm confusion attack.

The middleware `backend/internal/middleware/auth.go` reads the `auth_token`
cookie, validates it, and copies the claims into the Gin context under the
keys `userID`, `userEmail`, and `userRole`. It also puts the user id into the
request context so the logging can report it. A missing cookie answers 401, and
an invalid token answers 401 with a different message.

## The refresh token chain

The refresh token is 32 random bytes encoded as URL-safe base64. The raw value
never reaches the database. `auth.ComputeDigest` in `backend/internal/auth/jwt.go`
computes the SHA-256 digest and encodes it as hex, and only that digest is
stored and looked up. The same helper protects the password reset tokens and
the email verification tokens.

The refresh token table in `backend/internal/sqlc/schema/005_refresh_token.sql`
holds the user id, the token hash, a valid flag, a link to the next token, and
the expiry.

Rotation links the tokens into a chain. The query `CreateNextRefreshToken` in
`backend/internal/sqlc/queries/refresh_token.sql` inserts the successor token
and, in the same statement, marks the predecessor invalid and points its
`next_token_id` at the successor.

The query `InvalidateRefreshTokenFamily` walks that chain with a recursive
common table expression and marks every still-valid token in the family invalid.
The handler calls it in two situations: on logout, and when a client presents a
refresh token that is expired or already invalid.

## The refresh request

`backend/internal/handlers/auth_handler.go` handles the refresh route in this
order.

1. Read the `refresh_token` cookie. A missing cookie answers 401.
2. Look up the token by its digest. A missing record answers 401.
3. Check the expiry and the valid flag. A failed check answers 401 and then
   invalidates the whole token family, which kills any successor tokens that
   may still be live.
4. Create the successor refresh token and link it to the current one.
5. Load the user and mint a new access token.
6. Set both cookies again and answer with 204 No Content.

The client therefore never sees a token in a response body. Both tokens arrive
through cookies only.

## The logout request

The logout route clears both cookies first, then it looks up the refresh token
and invalidates its family. A missing cookie, a missing record, or a database
error still leaves the cookies cleared. The handler answers with the same
success message in the missing-cookie and missing-record cases, so the response
does not reveal whether a token existed.

## Password hashing

`backend/internal/auth/password.go` holds the password rules. Hashing uses
bcrypt with a cost factor of 12. Before hashing, the service checks the
password strength with the `go-password-validator` library, which requires an
entropy of at least 60 bits. The strength check runs on registration, on
password reset, and on user creation by an admin.

## The Google OAuth flow

The Google sign-in uses three steps.

1. `GET /api/auth/google` generates a random state from 16 bytes, stores it in
   an `oauth_state` cookie that lasts 300 seconds, and redirects the browser to
   the Google consent screen with that state.
2. `GET /api/auth/google/callback` compares the cookie state with the `state`
   query parameter. A mismatch answers 400 and the flow stops. The handler then
   clears the state cookie, exchanges the authorization code for a token, and
   reads the Google userinfo endpoint.
3. The handler calls `AuthService.GoogleLogin` in
   `backend/internal/service/auth_service.go`. The service looks up the account
   by the Google subject id. A match issues a token for that account. Without a
   match, the service creates an OAuth user with the role `player` and the
   verified flag that Google reported, and then issues a token.

The callback then sets both cookies and redirects the browser to the frontend
URL from the configuration.

See [Authorization Model and Ownership Checks](./authorization-model.md) for how
the role claim is used, and
[Frontend API Client and Automatic Token Refresh](../frontend/api-client-and-refresh.md)
for how the browser triggers the refresh.
