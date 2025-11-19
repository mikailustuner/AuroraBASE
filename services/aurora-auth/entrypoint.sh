#!/bin/bash
set -e

# URL encode password for DATABASE_URL
if [ -n "$POSTGRES_PASSWORD" ]; then
  ENCODED_PASSWORD=$(python3 -c "import urllib.parse; print(urllib.parse.quote('$POSTGRES_PASSWORD', safe=''))")
  export DATABASE_URL="postgresql://${POSTGRES_USER:-aurora}:${ENCODED_PASSWORD}@postgres:5432/${POSTGRES_DB:-aurora-core}"
fi

exec "$@"

