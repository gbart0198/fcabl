---
type: "Reference"
title: "Registration and email verification"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-3566ec3ec499eb969f464a9d
    resource: repo://backend/internal/handlers/auth_handler.go
  - id: openwiki-source-92c6665ae304344a29804ed9
    resource: repo://backend/internal/service/auth_service.go
  - id: openwiki-source-ad86e8db9405aaf30e0576b5
    resource: repo://backend/internal/service/email_service.go
  - id: openwiki-source-8252b778c09292f5d64f0b58
    resource: repo://backend/internal/service/email_verification_service.go
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## Registration

`AuthService.Register` in `backend/internal/service/auth_service.go` performs
the registration in this order.

1. Normalize the email address to lower case and trim spaces.
2. Look up the email. An existing account is rejected. A database error that
   is not a missing row is rejected with a generic message.
3. Check the password strength.
4. Hash the password with bcrypt.
5. Create the user with the role `player`, the phone number, the names, and the
   configured player fee as the starting fee remainder.
6. Mint the access token.

The service never returns the password hash, and the response body never
carries it.

`AuthHandler.Register` in `backend/internal/handlers/auth_handler.go` then
creates the refresh token, stores it, sets both cookies, and fires the
verification email in a goroutine. The goroutine builds its own context that
carries the request id and the user id, so the background log lines still
point at the registration request. The response therefore returns as soon as
the cookies are set, without waiting for the mail.

## The email seam

All outgoing mail goes through the `EmailService` interface in
`backend/internal/service/email_service.go`. The interface has one method,
`SendEmail`, and it takes a sender, a list of recipients, a subject, and an
HTML body.

The implementation in the same file creates a Resend client from the email API
key in the configuration and sends the message. The service package builds the
HTML bodies, one builder per mail type: the password reset mail, the
verification mail, the payment receipt mail, and the support failure alert.

Because the interface is the seam, the tests replace it with a fake and never
call Resend.

## Email verification

`backend/internal/service/email_verification_service.go` owns the verification
flow.

The token is 64 random bytes encoded as hex, so it is 128 characters long. Only
the SHA-256 digest of the token reaches the database, in the `token_hash`
column of the `email_verification_tokens` table. The token itself travels in
the link.

The link points to `{FRONTEND_URL}/verify-email?token=...` and the token
expires after 24 hours.

`VerifyEmail` looks the token up by its digest, and it only accepts a record
that is still valid. An expired token is invalidated in the database so it
cannot be retried, and the service answers with an expired message. A valid
token marks the user as verified and then invalidates the token. A failure to
invalidate the token after a successful verification is logged and ignored,
because the user is already verified.

## The resend cooldown

`ResendVerification` reads the most recent token for the user. When that token
is younger than one minute, the service returns the typed error
`ErrVerificationResendTooSoon` and does nothing else.

When the cooldown has passed, the service invalidates every valid token for
that user and creates a new one. A user with no previous token can resend
right away.

The handler maps the typed error to 429. A resend for an already verified user
answers 409.

## The password reset request

`RequestPasswordReset` in `backend/internal/service/auth_service.go` starts
with a lookup of the normalized email.

- When the address is unknown, the service logs the request and returns
  success with no token. It does not send mail and it does not create a
  record.
- When the address is known, the service generates a reset token, computes its
  digest, invalidates the previous reset tokens for that user, and stores the
  new digest with the expiry from the configuration.
- It then builds the reset link, sends the mail, and returns the raw token.

The handler never returns the token to the caller. It answers with a generic
message that says a link was sent if the address exists. The same message is
used for both cases, so the response does not reveal whether an address is
registered.

## The password reset confirmation

`ResetPassword` performs these steps.

1. Check the strength of the new password. A weak password produces a
   `BadRequestError`, which the handler maps to 400.
2. Look up the token by its digest. A missing or expired token also produces a
   `BadRequestError`.
3. Hash the new password.
4. Update the stored password for the user.
5. Revoke every refresh token for that user, so the sessions that existed
   before the reset stop working.
6. Mark the reset token as used.

A failure at any step after the lookup returns an internal error, and the
handler answers 500.

The reset token table stores the digest in the `token` column, and its lookup
query only accepts a token that is unused and not expired.

See [Authentication, Cookies, and Session Lifecycle](./authentication-and-sessions.md)
for how the session is issued after a reset, and
[Auth State, Profile, and Payment Screens](../frontend/auth-state-and-profile.md)
for the screens that use these flows.
