---
type: "Reference"
title: "Observability and rate limiting"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-4e319a7dc64e0654fdabcea6
    resource: repo://backend/internal/middleware/rate_limiter.go
  - id: openwiki-source-8e9b40c6385aafe7ceee121d
    resource: repo://backend/internal/middleware/request_logging.go
  - id: openwiki-source-05c6cabcd70d6ebb3f286991
    resource: repo://backend/internal/observability/context.go
  - id: openwiki-source-ab96a50b68625a53c14d5cea
    resource: repo://backend/router/router.go
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## The request id

`backend/internal/middleware/request_logging.go` starts every request with an
id. The id comes from the `X-Request-ID` header when the caller sends one.
Otherwise the middleware generates a random value from 12 bytes and encodes it
as hex.

The id goes into the request context through the observability helper, it is
stored in the Gin context, and it is echoed back in the response header with
the same name.

## The observability helpers

`backend/internal/observability/context.go` holds the context keys and the
helpers that read and write them.

The context carries two values. The request id is a string, and the user id is
an integer. The setter for the user id ignores a value that is not positive,
so an anonymous request has no user id.

`ContextFields` builds the shared log fields. It adds the request id when the
context has one, and it adds the user id when the context has one.
`AppendContextFields` starts from those shared fields and adds the fields that
the caller passes.

The appender is the shared style of the whole backend. The log calls read
`slog.ErrorContext` or `slog.WarnContext` with the request context and the
field list that the appender returned. Every log line of a request therefore
carries the same request id, and every line of an authenticated request also
carries the same user id.

## The request lifecycle logging

The request context middleware logs the start and the end of every request.

The start log records the method, the path, the query parameter names, and the
client IP. The query values are not logged, only the names, and the names are
sorted so the line is stable.

After the handler chain returns, the middleware adds the user id to the
context when the auth middleware set one. The completion log then records the
method, the path, the matched route, the status code, the duration, the client
IP, and the response size in bytes.

The log level depends on the status code.

- A status of 500 or more logs at the error level.
- A status of 400 or more logs at the warning level.
- Every other status logs at the info level.

## The rate limiter

`backend/internal/middleware/rate_limiter.go` holds the rate limiter. One
instance serves one protected endpoint, and the router creates one instance
per endpoint.

Each instance keeps a map from the client IP to a client record. The record
holds a token bucket and the time the client was last seen. The map is
guarded by a mutex, because the middleware runs on many goroutines at once.

The bucket is created with the configured rate and the configured burst size.
The `Allow` call takes one token from the bucket. When the bucket is empty,
the middleware answers 429 with a fixed message and stops the request.

A background goroutine in every limiter drops the clients that were not seen
for three minutes. The cleanup runs once a minute, so the map does not grow
without a bound.

## The configured limiters

The router creates these limiters.

| Name | Rate | Burst |
| --- | --- | --- |
| `login` | 5 requests per 5 minutes | 5 |
| `register` | 3 requests per 3 minutes | 3 |
| `password-reset` | 3 requests per 3 minutes | 3 |
| `resend-verification` | 3 requests per 3 minutes | 3 |
| `stripe-webhook` | 10 requests per second | 10 |

The limiter applies to the login route, the registration route, the password
reset request route, the resend verification route, and the Stripe webhook
route.

The client IP comes from the Gin client IP, which respects the trusted proxy
settings of the engine.

See [HTTP API Surface and Access Levels](../backend/api-surface.md) for the
routes that carry a limiter, and
[Deployment, Configuration, and Secrets](./deployment-and-configuration.md)
for the deployment that produces these logs.
