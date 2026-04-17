# Security Audit — Router Guards & Middleware

> Generated: 2026-04-10

---

## Route Group Structure

| Group | Middleware | Routes |
|---|---|---|
| `public` | CORS only | `/ping`, game/team reads, all `/auth/*` |
| `protected` | `AuthMiddleware` | `GET /user/:id`, `POST /team`, nested user group |
| `authorizedUserGroup` | `AuthMiddleware` + `UserMiddleware` | `PATCH /user/:id` |
| `admin` | `AuthMiddleware` + `AdminMiddleware` | All admin CRUD operations |

---

## Critical

- [ ] **Reset token leaked in HTTP response** — `auth_handler.go:180`
  The plaintext password reset token is returned in the JSON response body with only a comment saying "REMOVE IN PRODUCTION." This is a critical credential leak if deployed.

- [ ] **Reset token logged in plaintext** — `auth_service.go:198`
  The unhashed reset token is passed to `slog.Info(...)` — anyone with log access can reset any account.

- [ ] **Password reset not implemented** — `auth_service.go:224`
  `ResetPassword` immediately returns an error. The DB schema and queries exist but are never called. The token is generated but never stored, making the entire feature non-functional.

- [ ] **`oauth_state` CSRF cookie has `Secure=false`** — `auth_handler.go:297`
  The state token protecting against CSRF in the OAuth flow can be intercepted on non-HTTPS connections.
  ```go
  c.SetCookie("oauth_state", state, 300, "/", "", false, true)
  // Secure=false — transmitted over plain HTTP
  ```

---

## High

- [x] **`GET /user/:id` missing `UserMiddleware`** — `router.go`
  Any authenticated user can fetch any other user's profile by iterating IDs. The `authorizedUserGroup` applies `UserMiddleware` only to `PATCH /user/:id`, not to `GET /user/:id`.

- [x] **`RefreshAccessToken` silently ignores a DB error** — `auth_handler.go:247`
  If `GetUserByID` fails (e.g., deleted user), the error is ignored and a zero-value user struct is passed to `GenerateAccessToken`, likely causing a nil pointer panic on `*user.Role`.

- [x] **`POST /api/team` open to all authenticated users** — `router.go`
  Team creation is not admin-gated. Confirm whether this is intentional — if not, it should be moved under the `admin` group.

---

## Medium

- [x] **Role embedded in JWT — DB changes don't take immediate effect** — `jwt.go`
  If a user's role is changed (e.g., an admin is demoted), their existing JWT continues to grant the old role until expiry (`JWT_EXPIRATION_MINUTES`, default 15 min).

- [x] **Password strength check is only `len >= 8`** — `password.go:50`
  There is a `TODO` comment acknowledging this. No complexity rules, no common-password rejection.

- [x] **`next_token_id` type mismatch in schema** — `005_refresh_token.sql:6`
  Column is `INTEGER` but `id` is `BIGSERIAL` (`BIGINT`) — potential overflow at scale.

- [ ] **Reset token stored unhashed in DB** — `002_password_reset.sql`
  Refresh tokens are correctly stored as SHA-256 hashes. Password reset tokens are stored in plaintext — inconsistent and a security risk if the DB is compromised.

- [x] **OAuth token exchange uses `context.Background()`** — `auth_handler.go:330, 338`
  No request cancellation or timeout inheritance from the HTTP request context.

---

## Low

- [x] **`UserMiddleware` no-op when no `:id` param** — `middleware/auth.go:70–74`
  If `UserMiddleware` is ever applied to a route without an `:id` param, it silently passes all authenticated users through. Harmless currently, but a latent footgun for future routes.

- [ ] **No rate limiting on auth endpoints**
  `/login`, `/register`, and `/refresh` have no rate limiting — vulnerable to brute force and credential stuffing attacks.

- [ ] **CORS whitelist contains private LAN IPs** — `router.go:21–30`
  Private IPs (e.g., `192.168.1.130`) should not appear in a production CORS configuration.

- [ ] **Duplicate `updated_at` assignment in SQL** — `user.sql:32`
  `SET ... updated_at = $2, updated_at = NOW()` — the `$2` parameter is dead code and the binding is misleading.

---

## Informational

- [ ] **No index on `refresh_token.token_hash`** — `005_refresh_token.sql`
  Every token validation performs a full table scan. Add an index on `token_hash` for production scale.

- [ ] **`UserWithPasswordResponse` struct has `json:"passwordHash"` tag** — `response_models.go:24`
  If accidentally serialized to a response, the bcrypt hash would leak. Currently guarded by a test, but the field should not carry a JSON tag at all.

- [ ] **`JWTSecret` validated only for non-empty** — `main.go:24`
  Secret strength/entropy is not validated. A short or low-entropy secret weakens HS256 token security.

- [ ] **`GoogleRedirectURL` defaults to `http://`** — `config.go`
  The default redirect URL uses plaintext HTTP, which would be insecure if accidentally used in a production environment.

---

## Middleware Correctness — Summary

| Check | Status |
|---|---|
| `AdminMiddleware` always follows `AuthMiddleware` | Pass |
| `UserMiddleware` allows admin bypass | Pass |
| JWT algorithm confusion attack mitigated | Pass |
| `AuthMiddleware` aborts on missing/invalid token | Pass |
| `GET /user/:id` ownership enforced | **Fail** — `UserMiddleware` missing |
| Auth endpoints rate limited | **Fail** — no rate limiter present |
