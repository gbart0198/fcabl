---
type: "Reference"
title: "Test strategy"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-164e2da859b5277df81c7d94
    resource: repo://.github/workflows/ci.yml
  - id: openwiki-source-5ef83616f09ead591f7b4084
    resource: repo://backend/internal/handlers/auth_handler_test.go
  - id: openwiki-source-48953fe7121526b7fa33e8e8
    resource: repo://backend/internal/middleware/auth_middleware_test.go
  - id: openwiki-source-f2395f7e18ae08baa9fe2223
    resource: repo://backend/internal/middleware/request_logging_test.go
  - id: openwiki-source-d45049af36ad7147d0fd3237
    resource: repo://backend/internal/service/auth_service_test.go
  - id: openwiki-source-ca6db300730b47d591b2a115
    resource: repo://backend/internal/service/payment_service_test.go
  - id: openwiki-source-e72495c383d5a600460ddbe8
    resource: repo://frontend/src/api/auth.test.ts
  - id: openwiki-source-d19c68878aebd80f15469a8b
    resource: repo://frontend/src/api/client.test.ts
  - id: openwiki-source-378e3cf05ab0d05d335c68d5
    resource: repo://frontend/vite.config.ts
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The backend tests are unit tests with hand-written fakes

`backend/internal/service/test_utils.go` is a package placeholder in the
service package. The fakes live next to the suites that use them, so a suite
only carries the fakes it needs.

Every external boundary has an interface in the production code, and the tests
supply a fake for it.

- The repository interfaces have a fake that records the calls and returns a
  configured result or a configured error.
- The `EmailService` interface has a fake that records the sent requests and
  returns a configured error.
- The Stripe client has a narrow interface with one method, and the fake
  returns a prepared checkout session and records the parameters it received.

The fakes hold the result and the error in separate fields. A test sets the
error to inject a failure, and it reads the recorded call arguments to assert
what the code did.

Because every boundary is faked, `go test ./...` passes without Postgres,
Stripe, or Resend running.

## The backend suites

| Suite | Package |
| --- | --- |
| `auth_service_test.go` | `internal/service` |
| `email_verification_service_test.go` | `internal/service` |
| `payment_service_test.go` | `internal/service` |
| `game_service_test.go` | `internal/service` |
| `game_detail_service_test.go` | `internal/service` |
| `team_service_test.go` | `internal/service` |
| `user_service_test.go` | `internal/service` |
| `auth_handler_test.go` | `internal/handlers` |
| `payment_handler_test.go` | `internal/handlers` |
| `auth_middleware_test.go` | `internal/middleware` |
| `request_logging_test.go` | `internal/middleware` |

The auth service suite covers the registration and the login paths, the
refresh token storage and the family invalidation, the token verification, the
password reset request and confirmation, and the Google sign-in. Several
tests check that the service normalizes the email before it looks the user
up, and that the login path answers the same message for an unknown address
and for a wrong password.

The email verification suite covers the resend cooldown, the token rotation,
and the hashing of the token before the lookup and before the invalidation.

The payment suite covers the checkout session, the surcharge formula, and each
branch of the webhook handling: the completed event, the failed event, a
duplicate delivery, an invalid signature, a missing user id, and the two
emails. It also checks that a mail failure does not fail the payment.

The handler suite builds a small Gin router with the real handler and a fake
service, then it calls the route with a request recorder. It checks the status
codes, and it checks the cookie attributes directly: the auth cookie and the
refresh cookie must be HTTP-only, the secure flag follows the configuration,
and the refresh cookie must be scoped to `/api/auth`.

The middleware suite builds a router with one middleware and a trivial
downstream handler. It checks that a missing cookie answers 401, that a valid
token sets the context values, that the request stops when the middleware
aborts, and that the role and the ownership checks answer 403 in the right
cases. The request logging suite checks that the request id comes from the
header when the caller sends one and that the middleware generates one when the
caller does not, and that the rate limit middleware answers 429 while keeping
the request id.

## The frontend tests

The frontend uses Vitest with the node environment. The configuration sits in
`frontend/vite.config.ts`.

The current suites are unit tests for the API layer. `frontend/src/api/client.test.ts`
covers the shared client, and `frontend/src/api/auth.test.ts` covers the auth
module.

Both suites re-import the module under test before each case. The client
module holds the refresh state in module-level variables, and the auth module
depends on a mocked client. The fresh import resets that state between the
cases.

The auth suite replaces the client with a mock through the module mock system
of Vitest, so it never touches the network.

There are no browser or component tests at the moment.

## The CI workflow

`.github/workflows/ci.yml` runs on every push and pull request to the
`monorepo` branch. It has two jobs.

The backend job runs in the `backend` folder. It checks out the code, sets up
Go with the version from `backend/go.mod` and the module cache, and then runs
three commands: `go vet ./...`, `go test ./...`, and `go build ./cmd/api`.

The frontend job runs in the `frontend` folder. It checks out the code, sets up
Node 22 with the npm cache, installs the dependencies with `npm ci` using the
lock file, and then runs `npm test` and `npm run build`.

Both jobs use the same commands as the local checks, so a green local run
means a green build.

See [Frontend API Client and Automatic Token Refresh](../frontend/api-client-and-refresh.md)
for the client that the frontend suite covers.
