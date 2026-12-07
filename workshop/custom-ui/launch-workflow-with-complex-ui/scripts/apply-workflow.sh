#!/usr/bin/env bash
# Creates (or updates) the demo workflow in your Port organization.
# Safe to run more than once.
#
#   ./scripts/apply-workflow.sh
#
# Prefer to do it by hand? GUIDE.md step 5 shows the same thing in the Port UI.
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck source=scripts/lib.sh
source scripts/lib.sh

FILE="port-config/workflow.json"
ID=$(jq -r .identifier "$FILE")
TOKEN=$(get_token)

result=$(api POST /v1/workflows "$FILE")
status=$(echo "$result" | head -n1)

if [ "$status" = "409" ]; then
  echo "Workflow '$ID' already exists, updating it."
  result=$(api PUT "/v1/workflows/$ID" "$FILE")
  status=$(echo "$result" | head -n1)
fi

case "$status" in
  200 | 201) echo "OK: workflow '$ID' is in place." ;;
  *)
    echo "Failed (HTTP $status):" >&2
    echo "$result" | tail -n +2 >&2
    exit 1
    ;;
esac
