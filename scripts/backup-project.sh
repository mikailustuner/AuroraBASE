#!/usr/bin/env bash
set -euo pipefail

PROJECT_DB_URL="${1:-}"
DEST="${2:-backup.sql}"

if [ -z "$PROJECT_DB_URL" ]; then
  echo "usage: $0 <postgres_url> [output.sql]"
  exit 1
fi

pg_dump "$PROJECT_DB_URL" > "$DEST"
echo "backup written to $DEST"