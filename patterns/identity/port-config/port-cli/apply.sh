#!/usr/bin/env bash
#
# Adds the identity pattern's relation to Port's built-in _team blueprint, using the
# Port CLI, after checking that the GitHub integration's pieces are in place.
#
# _user needs no change. Port's default data model has the git_hub_user relation (and the
# git_hub_username mirror property) on _user. This script only checks that the relation exists.
#
# It is merge-only: existing properties, relations and mirror properties are kept.
# It is safe to run more than once.
#
# It does not apply the GitHub integration mapping. That is in
# ../definitions/integrations/github-mapping.yaml and is added in the Port UI (see GUIDE.md).
#
# Usage:
#   ./apply.sh              apply the blueprint additions
#   ./apply.sh --dry-run    show what would change, change nothing
#
# Configuration (environment variables):
#   PORT_CLIENT_ID, PORT_CLIENT_SECRET   required
#   PORT_API_URL                         default https://api.port.io/v1. Use https://api.us.port.io/v1 for a US organization

set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEFS="$(cd "$DIR/../definitions" && pwd)"

DRY_RUN=false
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=true ;;
    -h|--help) sed -n '2,16p' "${BASH_SOURCE[0]}"; exit 0 ;;
    *) echo "Unknown argument: $arg" >&2; exit 2 ;;
  esac
done

: "${PORT_CLIENT_ID:?PORT_CLIENT_ID is not set}"
: "${PORT_CLIENT_SECRET:?PORT_CLIENT_SECRET is not set}"
export PORT_API_URL="${PORT_API_URL:-https://api.port.io/v1}"

for tool in port jq; do
  command -v "$tool" >/dev/null 2>&1 || { echo "Missing required tool: $tool" >&2; exit 1; }
done

# The CLI reads PORT_CLIENT_ID, PORT_CLIENT_SECRET and PORT_API_URL from the environment.
# --no-env-file stops it from also loading .env files from the current directory.
api() { port api call "$@" --no-env-file; }

say() { printf '%s\n' "$*"; }

exists() { api "$1" -q >/dev/null 2>&1; }

READONLY_KEYS='["createdAt","updatedAt","createdBy","updatedBy"]'

# The names this pattern links to. The GitHub integration creates both blueprints on its first sync.
for blueprint in githubUser githubTeam; do
  if ! exists "/blueprints/${blueprint}"; then
    say "Blueprint '${blueprint}' does not exist. Sync the GitHub integration once, then run this script again." >&2
    exit 1
  fi
done

# Port's default data model has this relation on _user. The mapping in
# ../definitions/integrations/github-mapping.yaml sets it. Do not add a second one.
USER_RELATION="git_hub_user"
if [ "$(api "/blueprints/_user" --unwrap blueprint | jq -r --arg r "$USER_RELATION" '.relations | has($r)')" != "true" ]; then
  say "Blueprint '_user' has no '${USER_RELATION}' relation. New organizations have it in Port's default data model." >&2
  say "Check the integration version and the relation name on _user, then update github-mapping.yaml to match." >&2
  exit 1
fi

# Names of what a definition file adds, for the dry-run output.
additions_summary() {
  jq -r '[((.schema.properties // {}) | keys[]), (.relations // {} | keys[]), (.mirrorProperties // {} | keys[])] | join(", ")' "$1"
}

# Merge the additions in $2 into blueprint $1 and write the result.
merge_blueprint() {
  local id="$1" additions="$2" current body
  current="$(api "/blueprints/${id}" --unwrap blueprint)"
  body="$(jq --argjson ro "$READONLY_KEYS" --slurpfile add "$additions" '
      . as $cur
      | ($add[0]) as $a
      | $cur
      | del(.[$ro[]])
      | .schema.properties = ((.schema.properties // {}) + (($a.schema // {}).properties // {}))
      | .relations         = ((.relations // {})         + ($a.relations // {}))
      | .mirrorProperties  = ((.mirrorProperties // {})  + ($a.mirrorProperties // {}))
    ' <<<"$current")"
  if $DRY_RUN; then
    say "  would merge into ${id}: $(additions_summary "$additions")"
  else
    api "/blueprints/${id}" -X PUT --data "$body" >/dev/null
    say "  updated ${id}"
  fi
}

say "Port API: ${PORT_API_URL}"
$DRY_RUN && say "Dry run: nothing will be changed"

say ""
say "Blueprints"
say "  _user already has '${USER_RELATION}'. Nothing to add."
merge_blueprint "_team" "$DEFS/blueprints/team.json"

say ""
say "Done. The GitHub mapping is not applied by this script. See GUIDE.md step 4."
