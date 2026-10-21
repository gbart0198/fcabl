---
type: "Reference"
title: "Quickstart"
openwiki_generated: true
verified:
  - by: openwiki/0.7.2
    at: 2026-10-20T04:05:39.559Z
sources:
  - id: openwiki-source-164e2da859b5277df81c7d94
    resource: repo://.github/workflows/ci.yml
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
generated: { by: "pi", at: "2026-10-20T04:05:39.559Z" }
---


## What FCABL is

FCABL is the Fairfield County Adult Basketball League. The app is a community
league platform in one repository. It handles player registration with email
verification, the season schedule for the league, the entry of the game
scores, and the collection of the league fees through Stripe.

## The two folders

| Folder | Stack |
| --- | --- |
| `backend/` | Go with Gin, PostgreSQL, sqlc, and Docker. |
| `frontend/` | SolidJS with Vite, TypeScript, and npm. |

The two folders keep their own pre-merge history. The paths of the old
commits carry the folder prefix, so `git log -- backend/` reaches every
backend commit and `git revert` works on any of them.

## The run commands

Start the backend in the `backend` folder. The backend needs a running
PostgreSQL.

    cd backend
    go run ./cmd/api/main.go

Start the frontend in the `frontend` folder. The Vite dev server proxies the
`/api` path to the backend on port 8080.

    cd frontend
    npm install
    npm run dev

The full stack runs from the repository root with Docker. Copy the example
env file to the root, fill in the real values, and start the services.

    cp backend/.env.example .env
    docker compose up -d --build

## The verify commands

The backend check runs in the `backend` folder. It passes without Postgres,
Stripe, or Resend.

    go vet ./... && go test ./... && go build ./cmd/api

The frontend check runs in the `frontend` folder.

    npm test && npm run build

The CI workflow runs these same commands.

## The page map

### Architecture

| Page | What it answers |
| --- | --- |
| [System Overview and Composition Root](./architecture/system-overview.md) | What the system is, what the services are, and how a request travels through them. |
| [Backend Layering and Repository Boundaries](./architecture/backend-layering.md) | How the Go packages divide the work and where the generated code ends. |
| [Frontend Application Structure](./architecture/frontend-application-structure.md) | How the SolidJS app is organised, from the router to the stores. |

### Backend

| Page | What it answers |
| --- | --- |
| [HTTP API Surface and Access Levels](./backend/api-surface.md) | Which routes exist and what each one needs from the caller. |
| [Authentication and Session Lifecycle](./backend/authentication-and-sessions.md) | How the tokens, the cookies, and the refresh family work. |
| [Authorization Model and Ownership Checks](./backend/authorization-model.md) | How the role and the ownership decide who may act. |
| [Registration and Email Verification](./backend/registration-and-email-verification.md) | How an account is created and confirmed. |
| [Stripe Checkout, Webhooks, and League Fees](./backend/payments-and-fees.md) | How the fees are calculated, charged, and recorded. |
| [Game Schedule, Scoring, and Season Reset](./backend/schedule-and-games.md) | How the games, the scores, and the season archive work. |
| [Teams and Rosters](./backend/teams-and-rosters.md) | How a team, its members, and its schedule are read. |

### Data

| Page | What it answers |
| --- | --- |
| [Database Schema and Migrations](./data/database-schema.md) | What the tables, the keys, and the constraints are. |
| [SQLc Query Layer and Regeneration Workflow](./data/sqlc-workflow.md) | How a SQL change becomes Go code. |

### Frontend

| Page | What it answers |
| --- | --- |
| [Frontend API Client and Automatic Token Refresh](./frontend/api-client-and-refresh.md) | How the app calls the API and renews the session. |
| [Auth State, Profile, and Payment Screens](./frontend/auth-state-and-profile.md) | How the session state and the player screens work. |
| [Round-Robin Schedule Generation](./frontend/schedule-generation.md) | How the admin console builds a season schedule. |
| [Admin Console, Score Entry, and Team Management](./frontend/admin-console.md) | How the admin area works. |

### Operations

| Page | What it answers |
| --- | --- |
| [Deployment, Configuration, and Secrets](./operations/deployment-and-configuration.md) | Which variables the app reads and how the containers run. |
| [Observability, Request Tracing, and Rate Limiting](./operations/observability-and-rate-limiting.md) | How a request is logged and traced, and what protects the sensitive endpoints. |

### Testing

| Page | What it answers |
| --- | --- |
| [Test Suites and Continuous Integration](./testing/test-strategy.md) | What the tests cover and what CI runs. |
