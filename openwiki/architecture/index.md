# Files

- [Backend Layering and Repository Boundaries](backend-layering.md) - Explains the router to handler to service to repository to sqlc call chain in the FCABL Go API, the responsibility of each layer, and how include-based reads and nullable partial updates work.
- [Frontend application structure](frontend-application-structure.md)
- [System Overview and Composition Root](system-overview.md) - Explains the FCABL monorepo layout, the runtime topology with Postgres, the Go API, and Caddy, and how the Go composition root wires configuration, the database pool, the JWT service, the services, and the routes.
