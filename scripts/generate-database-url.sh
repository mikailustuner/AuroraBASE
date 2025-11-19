#!/bin/bash
# Database URL generator script for special characters in passwords
# Usage: ./scripts/generate-database-url.sh

# Read .env file
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# URL encode password
encode_url() {
    local string="${1}"
    local strlen=${#string}
    local encoded=""
    local pos c o

    for (( pos=0 ; pos<strlen ; pos++ )); do
        c=${string:$pos:1}
        case "$c" in
            [-_.~a-zA-Z0-9] ) o="${c}" ;;
            * ) printf -v o '%%%02x' "'$c"
        esac
        encoded+="${o}"
    done
    echo "${encoded}"
}

ENCODED_PASSWORD=$(encode_url "${POSTGRES_PASSWORD}")
DATABASE_URL="postgresql://${POSTGRES_USER}:${ENCODED_PASSWORD}@postgres:5432/${POSTGRES_DB}"

echo "DATABASE_URL=${DATABASE_URL}"

