#!/usr/bin/env bash
# Checks your setup, step by step, and tells you what to fix.
#
#   ./scripts/verify.sh          tools and credentials; the workflow and the widget
#                                upload are reported but do not fail (use it early)
#   ./scripts/verify.sh --all    also require the workflow and the widget upload
#   ./scripts/verify.sh --run    --all, then start the workflow once and wait for it
#
# --run starts one real run of the demo workflow in your organization. The
# workflow has no side effects, but the run appears in your run history.
set -uo pipefail
cd "$(dirname "$0")/.."
# shellcheck source=scripts/lib.sh
source scripts/lib.sh

WORKFLOW_ID=$(jq -r .identifier port-config/workflow.json)
PLUGIN_ID="workflow-launcher"
failures=0
STRICT=0
case "${1:-}" in --all|--run) STRICT=1 ;; esac

# Like fail, but only counts when --all or --run was given.
later() {
  if [ "$STRICT" -eq 1 ]; then fail "$1" "$2"; else echo "  NOT YET  $1"; echo "        -> $2"; fi
}

pass() { echo "  PASS  $1"; }
fail() { echo "  FAIL  $1"; echo "        -> $2"; failures=$((failures + 1)); }

echo "1. Tools"
node_major=$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)
if [ "$node_major" -ge 20 ]; then pass "Node $(node -v)"; else fail "Node 20 or later" "Install Node 20+ (see .nvmrc)."; fi

echo "2. Credentials"
TOKEN=""
if [ -z "${PORT_CLIENT_ID:-}" ] || [ -z "${PORT_CLIENT_SECRET:-}" ]; then
  fail "PORT_CLIENT_ID and PORT_CLIENT_SECRET are set" "Export both (GUIDE.md, step 2)."
else
  pass "Credentials are set (API: $PORT_BASE_URL)"
  TOKEN=$(get_token 2>/dev/null) || TOKEN=""
  if [ -n "$TOKEN" ]; then pass "Port accepted the credentials"; else fail "Port accepted the credentials" "Check the values, and PORT_BASE_URL if your org is in the US region."; fi
fi

echo "3. Workflow"
if [ -n "$TOKEN" ]; then
  status=$(api GET "/v1/workflows/$WORKFLOW_ID" | head -n1)
  if [ "$status" = "200" ]; then pass "Workflow '$WORKFLOW_ID' exists"; else later "Workflow '$WORKFLOW_ID' exists (HTTP $status)" "Create it: ./scripts/apply-workflow.sh (GUIDE.md, step 5)."; fi
else
  echo "  skipped (no token)"
fi

echo "4. Widget upload"
CLI="widget/node_modules/.bin/port-plugins"
if [ -x "$CLI" ]; then
  if "$CLI" get "$PLUGIN_ID" >/dev/null 2>&1; then pass "Plugin '$PLUGIN_ID' is uploaded"; else later "Plugin '$PLUGIN_ID' is uploaded" "Run 'npm run upload' in widget/ (GUIDE.md, step 6). Make sure step 2 (credentials) is done first."; fi
else
  later "Plugin '$PLUGIN_ID' is uploaded" "Run 'npm ci' in widget/ (step 3), then 'npm run upload' (step 6)."
fi

if [ "${1:-}" = "--run" ] && [ -n "$TOKEN" ]; then
  echo "5. End-to-end run"
  body=$(mktemp)
  jq -n '{inputs: {service: "claims-scoring", change: "scale_out", targets: ["preprod-EUS"], notes: "verify.sh"}}' >"$body"
  result=$(api POST "/v1/workflows/$WORKFLOW_ID/runs?trigger_node=trigger" "$body")
  rm -f "$body"
  status=$(echo "$result" | head -n1)
  run_id=$(echo "$result" | tail -n +2 | jq -r '.workflowRun.identifier // empty')
  if [ -z "$run_id" ]; then
    fail "Workflow run started (HTTP $status)" "$(echo "$result" | tail -n +2 | jq -r '.message // .error // "see response"')"
  else
    for _ in $(seq 1 15); do
      run=$(api GET "/v1/workflows/runs/$run_id" | tail -n +2)
      [ "$(echo "$run" | jq -r '.workflowRun.status')" = "COMPLETED" ] && break
      sleep 2
    done
    outcome=$(echo "$run" | jq -r '.workflowRun.result')
    if [ "$outcome" = "SUCCESS" ]; then pass "Run $run_id completed with SUCCESS"; else fail "Run $run_id finished with '$outcome'" "Open the run in Port to see which step failed."; fi
  fi
fi

echo
if [ "$failures" -eq 0 ]; then echo "All checks passed."; else echo "$failures check(s) failed."; exit 1; fi
