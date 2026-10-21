---
type: "Reference"
title: "Api client and refresh"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-df944745b60e8c0af256f391
    resource: repo://frontend/src/api/auth.ts
  - id: openwiki-source-d19c68878aebd80f15469a8b
    resource: repo://frontend/src/api/client.test.ts
  - id: openwiki-source-e1203af9dfebfe1b0264745d
    resource: repo://frontend/src/api/client.ts
  - id: openwiki-source-03ae19365ad4429650d9c601
    resource: repo://frontend/src/api/games.ts
  - id: openwiki-source-c2b8e027fd089a1a362e4398
    resource: repo://frontend/src/api/teams.ts
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## One entry point for every request

`frontend/src/api/client.ts` holds the only place that calls `fetch` for the
API. Every module in `frontend/src/api/` goes through it.

The client has three behaviours worth knowing.

- It prefixes every endpoint with the `/api` base path.
- It always sends `credentials: "include"`, so the browser attaches the
  session cookies.
- It sets the `Content-Type: application/json` header by default, and it lets
  a caller override the headers.

The client returns the parsed JSON body. It throws an `ApiError` when the
response is not successful.

## The 401 refresh and retry protocol

When a response has the status 401, and the request was not the refresh
request itself, the client runs a refresh sequence.

1. It calls `POST /auth/refresh` with the credentials included.
2. It waits for that call to finish.
3. It repeats the original request with the same options and the same body.
4. It returns the parsed result of the retry.

The refresh endpoint is excluded from the protocol, so a 401 from the refresh
call cannot start another refresh.

If the refresh fails, the client throws the error of the original response
instead of the refresh error. The caller sees the same status it saw before.

## The single-flight guard

Two module-level variables guard the refresh. `isRefreshing` records whether a
refresh is already running, and `refreshPromise` holds the promise of that
refresh.

When a 401 arrives and no refresh is running, the client sets the flag, starts
the refresh, and stores the promise. When another 401 arrives while the
refresh runs, the client does not start a second refresh. It waits for the
same promise.

The promise clears both variables when it settles, so the next 401 starts a new
refresh.

Without the guard, a screen that fires several requests at once would send
several refresh calls, and each of them would rotate the refresh token. Only
the last rotation would survive.

## Empty bodies

Some endpoints answer with 204 No Content, and some answer with an empty
body. The client checks for the status 204 and for a `content-length` header of
zero. In both cases it returns `undefined` instead of trying to parse the
body.

The check runs again on the retry response.

## The error type

`ApiError` carries the HTTP status and the message. The message comes from
the `error` field of the response body. When the body has no such field, the
client uses a fixed fallback message that asks the user to contact support.

When the response body is not valid JSON, the client treats it as an empty
object and uses the same fallback message.

## The API modules

Each area of the API has its own module with typed functions.

| Module | Area |
| --- | --- |
| `client.ts` | The shared fetch wrapper. |
| `auth.ts` | Login, register, verify, logout, verification email, password reset. |
| `games.ts` | The public game reads. |
| `gameAdmin.ts` | The admin game and game detail writes and reads. |
| `teams.ts` | The team reads and the team creation. |
| `admin.ts` | The admin user, payment, and team operations. |
| `profile.ts` | The profile partial update. |
| `payment.ts` | The checkout session creation. |

The modules unwrap the backend envelope. A call that needs the payload reads
`res.data`, because the backend answers with `{"data": ...}`. The auth module
goes one level deeper and reads `res.data.user` for the login and register
responses.

Two modules use the optional chaining form `res?.data`. They use it for the
endpoints that can answer with an empty body.

The teams module handles a special case. The team read may answer with a
wrapped team or with a wrapped list, so the module checks the shape before it
reads the team.

## The test approach

`frontend/src/api/client.test.ts` covers the client. It re-imports the module
before each test, because the module-level refresh variables hold state
between calls. The tests cover the success path, the error path, the refresh
call, the retry, the failed refresh, the refresh endpoint that answers 401
itself, the single-flight behaviour with concurrent requests, the empty body
handling, and the fallback message when the body carries no error text.

See [Auth State, Profile, and Payment Screens](./auth-state-and-profile.md) for
the state that uses these modules.
