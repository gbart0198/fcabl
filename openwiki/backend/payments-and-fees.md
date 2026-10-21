---
type: "Reference"
title: "Payments and fees"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-b0d76073445e42467435998b
    resource: repo://backend/internal/config/config.go
  - id: openwiki-source-cc37b4efb944d438403f923e
    resource: repo://backend/internal/repository/user_repository.go
  - id: openwiki-source-95219b448c121386c29f5591
    resource: repo://backend/internal/service/payment_service.go
  - id: openwiki-source-925c02cb5cc96acfadffc26c
    resource: repo://backend/internal/sqlc/queries/payments.sql
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The fee model

Every league account carries a fee balance. The `users` table has a
`fee_remainder` column in cents. The account starts with the value of the
`FEE_REMAINDER` configuration variable, which defaults to 10000 cents.

The balance is the amount that the player still owes. The payment flow reduces
it, and it never goes below zero.

## Creating a checkout session

`backend/internal/service/payment_service.go` holds the checkout logic in
`CreateCheckoutSession`. The method applies these checks in order.

1. The user id must be a positive number.
2. The idempotency key must be present after trimming spaces.
3. The amount must be greater than zero.
4. The user must exist and must have a fee remainder.
5. The amount must not exceed the fee remainder.

The method then computes the surcharge and builds the Stripe session. The
session carries the user id in `ClientReferenceID`, the user email as the
customer email, and four metadata values: `userId`, `principalAmount`,
`processingFeeAmount`, and `totalChargeAmount`. The idempotency key is set on
the request, so a repeated call with the same key returns the same session
instead of creating a second one.

The method returns the session id, the checkout URL, the amount, and the
currency.

## The surcharge math

`calculateStripeChargeAmounts` in `backend/internal/service/payment_service.go`
turns the requested principal into the amount that the card processor charges.
It uses a fixed fee of 30 cents and a gross rate of 971 out of 1000, which is
the complement of the 2.9 percent card surcharge.

The formula rounds the gross amount up, so the league nets the requested
principal after the processor takes its cut. The method returns the total
charge amount and the processing fee amount. It rejects an amount that is not
positive and an amount above the supported integer range.

The surcharge becomes a second line item in the checkout session, named
"Processing Fee", next to the principal line item named "FCABL Payment".

## Handling the webhook

Stripe calls `POST /api/payment/webhook/stripe`. The handler reads the raw
body, puts it back on the request, and passes the body and the
`Stripe-Signature` header to the service.

`HandleStripeWebhook` verifies the signature against the configured webhook
secret and then switches on the event type.

- `checkout.session.completed` is recorded with the status `completed`.
- `checkout.session.async_payment_failed` and `checkout.session.expired` are
  both recorded with the status `failed`.
- Every other event type is ignored and logged.

The signature check ignores a Stripe API version mismatch, so a Stripe upgrade
does not break the webhook.

## Recording the payment

`recordCheckoutSessionEvent` first checks for a duplicate. It looks the
checkout session id up in the payments table, and it returns without any write
when the record already exists. A database error other than a missing row
stops the handler.

The method then reads the user id and the principal amount from the session.
The user id comes from `ClientReferenceID`, and the method falls back to the
`userId` metadata value. The principal amount comes from the `principalAmount`
metadata value, and the method falls back to the session subtotal. A session
without either value fails the recording.

The write differs by status. A completed payment calls
`CreateCompletedPaymentAndApplyFee`. A failed payment calls `CreatePayment`.

Both queries live in `backend/internal/sqlc/queries/payments.sql`. The
completed query is a single statement. It first updates the user row and
subtracts the amount from `fee_remainder` with a `GREATEST` floor of zero, and
it then inserts the payment row from that updated user. Because both actions
share one statement, the balance reduction and the payment record cannot
diverge.

A write that fails with a duplicate key error is treated as a repeated
delivery, and the method returns without an error. Any other write failure is
returned to the handler, which answers 400.

## The two emails

A completed payment sends a receipt email to the player. A failed payment
sends an alert email to the support address from the configuration.

Both emails are sent in a background task. `asyncWithContext` copies the
request id and the user id into a fresh background context, so the log lines
from the background task still carry the request id. The payment service keeps
a `runAsync` field for this, which lets a test run the task synchronously.

A failure to send the email is not fatal. The background task logs the error
and stops, and the payment is already recorded.

See [Database Schema and Migrations](../data/database-schema.md) for the tables
behind the fees, and
[Auth State, Profile, and Payment Screens](../frontend/auth-state-and-profile.md)
for the player-facing payment flow.
