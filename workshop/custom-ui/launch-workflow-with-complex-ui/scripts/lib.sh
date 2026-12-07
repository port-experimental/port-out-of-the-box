#!/usr/bin/env bash
# Shared helpers for the workshop scripts. Source this file; do not run it.
#
# Environment variables
#   PORT_CLIENT_ID, PORT_CLIENT_SECRET   Port API credentials (required)
#   PORT_BASE_URL                        Port API base URL, no trailing slash.
#                                        EU (default): https://api.port.io
#                                        US:           https://api.us.port.io

PORT_BASE_URL="${PORT_BASE_URL:-https://api.port.io}"

need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Missing required tool: $1" >&2
    exit 1
  }
}
need curl
need jq

require_credentials() {
  : "${PORT_CLIENT_ID:?Set PORT_CLIENT_ID (see GUIDE.md, step 2)}"
  : "${PORT_CLIENT_SECRET:?Set PORT_CLIENT_SECRET (see GUIDE.md, step 2)}"
}

# Prints an access token. Never prints the credentials.
get_token() {
  require_credentials
  local resp
  resp=$(curl -sS -X POST "$PORT_BASE_URL/v1/auth/access_token" \
    -H 'Content-Type: application/json' \
    -d "$(jq -n --arg id "$PORT_CLIENT_ID" --arg s "$PORT_CLIENT_SECRET" \
      '{clientId: $id, clientSecret: $s}')")
  echo "$resp" | jq -er '.accessToken' 2>/dev/null || {
    echo "Could not get a token. Check your credentials and PORT_BASE_URL (region)." >&2
    exit 1
  }
}

# api METHOD PATH [JSON_BODY_FILE]  -> prints "<http status>" on the first line,
# then the response body. Requires $TOKEN to be set.
api() {
  local method="$1" path="$2" body="${3:-}"
  local args=(-sS -w '\n%{http_code}' -X "$method" "$PORT_BASE_URL$path"
    -H "Authorization: Bearer $TOKEN")
  # Only declare JSON when there is a body: Port rejects an empty body that is
  # labelled application/json (for example on DELETE) with HTTP 400.
  [ -n "$body" ] && args+=(-H 'Content-Type: application/json' --data @"$body")
  local out
  out=$(curl "${args[@]}")
  echo "${out##*$'\n'}"
  echo "${out%$'\n'*}"
}
