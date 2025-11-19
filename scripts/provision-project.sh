#!/usr/bin/env bash
set -euo pipefail

API="${AURORA_API:-http://localhost:4600}"

if [ $# -lt 2 ]; then
  echo "usage: $0 <name> <slug> [description]"
  exit 1
fi

NAME="$1"
SLUG="$2"
DESC="${3:-}";

curl -sS -X POST "$API/projects" \
  -H 'Content-Type: application/json' \
  -d "{\"name\":\"$NAME\",\"slug\":\"$SLUG\",\"description\":\"$DESC\"}"