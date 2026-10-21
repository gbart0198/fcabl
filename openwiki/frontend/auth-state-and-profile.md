---
type: "Reference"
title: "Auth state and profile"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-454c9bcdde0b77b35e0fc994
    resource: repo://frontend/src/App.tsx
  - id: openwiki-source-0b3232842f971dfb5eaabace
    resource: repo://frontend/src/pages/PasswordReset.tsx
  - id: openwiki-source-30781bd64e3f11530d3b4c54
    resource: repo://frontend/src/pages/PaymentSuccess.tsx
  - id: openwiki-source-b2f9596682196b2373dbde0b
    resource: repo://frontend/src/pages/Profile.tsx
  - id: openwiki-source-a5ab7d17f8267b32282048e5
    resource: repo://frontend/src/pages/VerifyEmail.tsx
  - id: openwiki-source-746170d25a7c86c755717fc4
    resource: repo://frontend/src/store/auth.tsx
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The auth provider

`frontend/src/store/auth.tsx` holds the session state in a Solid context. The
provider wraps the whole router, so every page can read the session.

The context exposes the user, the auth loading flag, and the derived helpers
`isAuthenticated`, `isAdmin`, and `isUserProfileComplete`. It also exposes the
actions `login`, `register`, `logout`, and `requestVerificationEmail`, plus the
toast controls for the two warnings.

The provider restores the session when it mounts. It calls the verify
endpoint, stores the returned user, and clears the loading flag. The verify
call never throws, because the API module catches the error and returns null
for a missing session.

The login and register handlers both wait for the loading flag to clear before
they start, and they set it again while they run. After the call, they resolve
the user through the verify endpoint, so the stored user always comes from the
server. The logout handler clears the user and the two warning flags even when
the API call fails, because the client state must not keep a stale session.

## The completeness rule

`isUserProfileComplete` checks four fields on the user. The first name, the
last name, and the phone number must have text, and the team id must not be
null. A user that is not logged in counts as complete, so the rule never
blocks the public pages.

The provider uses this rule for two warnings.

- When the email is not verified, it shows the unverified email warning.
- When the profile is incomplete, it shows the incomplete profile warning.

The Layout in `frontend/src/App.tsx` renders both warnings as toasts. The
unverified email toast has a button that requests a new verification email and
shows the error from that request below the button. The incomplete profile
toast has a button that asks the provider to open the complete profile modal
and then navigates to the profile page.

## The profile screen

`frontend/src/pages/Profile.tsx` has two modes.

The read mode shows the first name, the last name, the phone number, the
email, the team membership, and the remaining fees. The team name comes from a
resource that loads the team by the id on the user. The remaining fees panel
shows the balance in dollars, and it turns green when the balance is zero.

The edit mode shows a form with the two names and the phone number. The phone
number uses the phone input component, which reports the value in the E.164
format and reports whether the value is valid. The submit button stays
disabled until both names have text and the phone number is valid.

Saving calls the profile partial update with the three fields, and it then
updates the stored user with the same values, so the screen does not need a
reload.

The screen also shows the verification banner when the email is not verified,
with a button that requests a new verification email.

## The payment flow

The payment modal in the profile screen collects the amount to pay.

The input is a text field in dollars. The parsing removes the currency symbol,
the commas, and the spaces. It then accepts a value with at most two decimal
places and converts it to cents. Anything else is rejected as invalid.

The validation rules are three.

- An empty amount is invalid.
- An amount below 100 cents is invalid, because the minimum payment is one
  dollar.
- An amount above the remaining fee balance is invalid.

The request carries a random idempotency key, which the browser generates
with `crypto.randomUUID`, and the amount in cents. On success the screen
sends the browser to the checkout URL from the response. When the response has
no URL, the screen raises an error and shows it.

## The result screens

Three routes handle the return from Stripe: the success path, the cancel
path, and the error path.

The success screen shows a confirmation and says that the remaining fees will
be updated shortly. It does not read any payment data and it does not confirm
anything with the server.

That is deliberate. The backend records the payment when the Stripe webhook
arrives, and the webhook is the only authoritative source for a completed
payment. The redirect only tells the browser where to send the player.

## The verification and reset screens

`frontend/src/pages/VerifyEmail.tsx` reads the token from the query string on
mount and posts it to the verification endpoint. On success it updates the
stored user so the email verified flag becomes true, and it dismisses the
unverified email toast. When the session exists, the screen offers a link back
to the home page. When it does not exist, the screen opens the auth modal.

`frontend/src/pages/PasswordReset.tsx` reads the token from the query string
and shows two password fields. The submit is blocked when the token is
missing or when the two passwords differ. On success it clears both fields.

See [Frontend API Client and Automatic Token Refresh](./api-client-and-refresh.md)
for the request layer, and
[Stripe Checkout, Webhooks, and League Fees](../backend/payments-and-fees.md)
for the server side of the payment.
