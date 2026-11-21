# 0003. Structured logging, logged once at the boundary, redacted by default

- Status: Accepted

## Decision

- **The logger is installed twice.**
  - `main` installs a logger from the process environment before config loads, so config
    errors are already in the final format.
  - It is rebuilt after `.env` has been read.
  - Missing required variables are reported by name only, never by value.
- **Request context is added automatically.**
  - The `contextHandler` adds `request_id` and `user_id` from ctx to every `*Context` call,
    unless the caller already supplied them.
  - Logs from services and repositories therefore correlate with a request without passing
    IDs around.
  - `SetupLogger` also routes the standard library `log` package through slog.
- **Errors are logged once, at the boundary.**
  - `logRequestError`: not-found results and client cancellations log at warn; everything else
    logs at error.
  - `logInvalidRequest`: names the offending field, never its value.
  - `logAction`: records successful state changes as an audit trail keyed by the acting
    `user_id`.
  - `logQueryError`: repositories log failed queries at **debug** only, adding the exact
    operation when `LOG_LEVEL=debug`.
- **Error attributes are standardized.**
  - `ErrorAttrs` emits the message, the innermost concrete error type, and the Postgres
    SQLSTATE and constraint name.
  - The Postgres `detail` field is never included, because it echoes row values such as emails
    and names.
- **Redaction is the backstop, not the plan.** Never log emails, phone numbers, passwords,
  tokens or names; log IDs instead. The handler still redacts:
  - any key that contains a sensitive fragment: password, secret, token, cookie,
    authorization, api_key, email, phone, otp, and similar;
  - the exact keys `code` (OAuth code), `state` (OAuth state), `to` and `from` (email
    recipients). As substrings these would match too many harmless keys;
  - except identifiers and presence flags: keys ending in `_id`, `_ids` or `_type`, and keys
    starting with `has_` or `is_` (such as `refresh_token_id` and `has_email`). These describe
    sensitive data without containing it;
  - except booleans, which cannot carry a secret (for example `secure_cookies`);
  - email addresses inside free-form strings and error messages, which are scrubbed by regex.
- **Email recipients are not logged.** Callers log `user_id` instead.
- **Panics go through our own recovery middleware.**
  - `RecoveryMiddleware` replaces `gin.Recovery`, which dumps raw request headers (including
    the `auth_token` and `refresh_token` cookies) to stderr.
  - Ours logs the panic and stack as one structured record with the request ID, and nothing
    from the headers or body.
  - If the client has gone away, the stack trace is skipped.
  - `RequestContextMiddleware` must be registered **before** recovery, so the request ID is on
    the context and the completion log still records the 500.

## Former comment locations

- `backend/internal/observability/logger.go`
- `backend/internal/handlers/utils.go`
- `backend/internal/repository/repo_utils.go`
- `backend/internal/middleware/recovery.go`
- `backend/router/router.go`
- `backend/internal/service/email_service.go`
- `backend/cmd/api/main.go`
