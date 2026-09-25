#!/bin/sh
set -eu

if [ "${APP_ENV:-production}" != "dev" ]; then
	echo "Skipping development seed data because APP_ENV is not dev"
	exit 0
fi

echo "Loading development seed data"
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f /seed_data.sql
