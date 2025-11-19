#!/usr/bin/env bash
set -euo pipefail

API="${AURORA_API:-http://localhost:4600}"
PROJECT_ID="${1:-}"

if [ -z "$PROJECT_ID" ]; then
  echo "usage: $0 <project_id>"
  exit 1
fi

curl -sS "$API/projects/$PROJECT_ID/config" | jq '.'