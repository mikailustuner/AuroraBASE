#!/bin/sh
set -e

# URL encode password function
urlencode() {
  # Use Python to URL encode if available
  if command -v python3 >/dev/null 2>&1; then
    echo -n "$1" | python3 -c "import sys, urllib.parse; print(urllib.parse.quote(sys.stdin.read()))"
  else
    # Fallback: basic encoding with sed (handles most common cases)
    echo "$1" | sed 's/%/%25/g; s/#/%23/g; s/@/%40/g; s/:/%3A/g; s/\*/%2A/g; s/+/%2B/g; s/ /%20/g; s/!/%21/g; s/"/%22/g; s/\$/%24/g; s/&/%26/g; s/'\''/%27/g; s/(/%28/g; s/)/%29/g; s/,/%2C/g; s/-/%2D/g; s/\./%2E/g; s/\//%2F/g; s/;/%3B/g; s/</%3C/g; s/=/%3D/g; s/>/%3E/g; s/?/%3F/g; s/\[/%5B/g; s/\\/%5C/g; s/\]/%5D/g; s/\^/%5E/g; s/_/%5F/g; s/`/%60/g; s/{/%7B/g; s/|/%7C/g; s/}/%7D/g; s/~/%7E/g'
  fi
}

# Get environment variables
POSTGRES_USER="${POSTGRES_USER:-aurora}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-change_me_postgres}"
POSTGRES_DB="${POSTGRES_DB:-aurora-core}"

# URL encode the password
ENCODED_PASSWORD=$(urlencode "$POSTGRES_PASSWORD")

# Set DATABASE_URL with encoded password (always set, even if DATABASE_URL already exists)
export DATABASE_URL="postgresql://${POSTGRES_USER}:${ENCODED_PASSWORD}@postgres:5432/${POSTGRES_DB}"

# If command is provided, execute it
if [ $# -gt 0 ]; then
  exec "$@"
fi

