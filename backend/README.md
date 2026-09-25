# Backend API

This repository contains the backend API for the FCABL project.

## Local Development

```bash
cp .env.example .env
go run ./cmd/api/main.go
```

## Docker

```bash
cp .env.example .env
docker compose up --build
```

On first launch, the database container always applies schema files.

If `APP_ENV=dev`, the database also loads `seed_data.sql` automatically during first-time initialization. If `APP_ENV` is anything else, seed data is skipped.

## Backups

Use `backup-db.sh` to create a Postgres dump from the running `db` container.

The script automatically loads `.env` from the repo root by default. Override: `ENV_FILE=/path/to/.env`

The following values are read from the environment or `.env`:

- `BACKUP_DIR`: host directory where dump files should be written
- `DB_CONTAINER`: Postgres container name, defaults to `fcabl-db`
- `POSTGRES_USER`
- `POSTGRES_DB`
