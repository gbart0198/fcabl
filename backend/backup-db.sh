#!/bin/sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname "$0")" && pwd)
ENV_FILE=${ENV_FILE:-$SCRIPT_DIR/.env}

if [ -f "$ENV_FILE" ]; then
	set -a
	. "$ENV_FILE"
	set +a
fi

BACKUP_DIR=${BACKUP_DIR:-}
DB_CONTAINER=${DB_CONTAINER:-fcabl-db}
POSTGRES_USER=${POSTGRES_USER:-}
POSTGRES_DB=${POSTGRES_DB:-}
TIMESTAMP=$(date +%F_%H-%M-%S)

if [ -z "$BACKUP_DIR" ]; then
	echo "BACKUP_DIR is required"
	exit 1
fi

if [ -z "$POSTGRES_USER" ]; then
	echo "POSTGRES_USER is required"
	exit 1
fi

if [ -z "$POSTGRES_DB" ]; then
	echo "POSTGRES_DB is required"
	exit 1
fi

mkdir -p "$BACKUP_DIR"

BACKUP_FILE="$BACKUP_DIR/${POSTGRES_DB}_$TIMESTAMP.dump"

docker exec "$DB_CONTAINER" pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc > "$BACKUP_FILE"

echo "Created backup: $BACKUP_FILE"
