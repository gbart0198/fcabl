# 0005. Cookie sessions, anti-enumeration and Google sign-in

- Status: Accepted

## Decision

- **Sessions live in HTTP-only cookies.**
  - `auth_token` is scoped to `/`. `refresh_token` is scoped to `/api/auth`.
  - `SECURE_COOKIES=true` is set in production (HTTPS) and left unset for local HTTP, otherwise
    cookies do not round-trip.
  - The OAuth state cookie mirrors the same Secure flag.
- **Refresh tokens rotate.**
  - Using a refresh token issues a new one and invalidates the old one.
  - Tokens are stored as SHA-256 hashes, never plaintext.
- **The frontend refreshes once per burst of 401s.**
  - `src/api/client.ts` retries a request that got a 401 after a single shared refresh.
    Concurrent 401s await the same promise.
  - Because that state is module-level, the client tests re-import the module fresh for each
    test.
- **The API never confirms whether an account exists.**
  - A login with an unknown user and a login with a wrong password return the same message.
  - A password-reset request for an unknown email still returns success.
- **Logout always succeeds.**
  - The server clears the auth cookies and returns success even when the refresh token is
    missing or invalid, so the response leaks nothing about token validity.
  - The frontend clears client state even if the logout call fails (best effort).
- **Email verification**
  - The verification email is sent asynchronously so it does not delay registration.
  - `POST /api/auth/verify-email` is deliberately unauthenticated, because the user may have no
    session when they click the link.
  - Tokens are 64 random bytes, hex-encoded (128 characters), and expire after 24 hours.
  - Expired tokens are invalidated so they cannot be retried.
  - A used token is invalidated. If that invalidation fails after the user has been marked
    verified, the failure is logged and not treated as fatal.
  - Resend rotates the active token and has a one-minute cooldown.
- **Google sign-in**
  - The OAuth `state` is a random value held in a short-lived cookie for CSRF protection. It is
    cleared as soon as the callback has read it.
  - The callback matches on Google ID only. If no user has that ID, it creates a new OAuth
    user. It does **not** auto-link to an existing account with the same email.
  - `SetGoogleID` exists in the repository for linking, but nothing calls it yet.
  - Schema `004` made `password_hash` and `phone_number` nullable, because Google-only users
    have neither.
  - Postgres treats NULLs as distinct under UNIQUE, so phone numbers that are set stay unique
    without a partial index.
- **`UserMiddleware` authorization**
  - Admins pass.
  - Other users pass only when the route `:id` equals their own user ID.
  - Routes without an `:id` parameter pass through.
- **Testing note**
  - `clearAuthCookies` sets `MaxAge=-1`, which serializes as `Max-Age=0` with an empty value.
  - `http.Response.Cookies()` drops such cookies, so tests inspect the raw `Set-Cookie` header.

## Former comment locations

- `backend/internal/handlers/auth_handler.go`
- `backend/internal/service/auth_service.go`
- `backend/internal/service/email_verification_service.go`
- `backend/internal/config/config.go`
- `backend/internal/middleware/auth.go`
- `backend/internal/sqlc/schema/004_google_oauth.sql`
- the auth tests
- `frontend/src/store/auth.tsx`
- `frontend/src/api/client.test.ts`
