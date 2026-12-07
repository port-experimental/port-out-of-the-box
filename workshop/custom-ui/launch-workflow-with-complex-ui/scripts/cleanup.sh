#!/usr/bin/env bash
# Removes what this workshop created: the workflow and the uploaded widget.
# The dashboard page is removed by hand (GUIDE.md, "Clean up").
#
#   ./scripts/cleanup.sh          asks for confirmation
#   ./scripts/cleanup.sh --yes    no prompt
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck source=scripts/lib.sh
source scripts/lib.sh

WORKFLOW_ID=$(jq -r .identifier port-config/workflow.json)
PLUGIN_ID="workflow-launcher"

echo "This will delete:"
echo "  - workflow '$WORKFLOW_ID' (and its run history)"
echo "  - plugin   '$PLUGIN_ID'   (the uploaded widget)"
echo "in the organization behind PORT_CLIENT_ID (API: $PORT_BASE_URL)."
if [ "${1:-}" != "--yes" ]; then
  read -r -p "Continue? [y/N] " answer
  [ "$answer" = "y" ] || { echo "Cancelled."; exit 0; }
fi

TOKEN=$(get_token)

result=$(api DELETE "/v1/workflows/$WORKFLOW_ID")
status=$(echo "$result" | head -n1)
case "$status" in
  200 | 204) echo "Deleted workflow '$WORKFLOW_ID'." ;;
  404) echo "Workflow '$WORKFLOW_ID' was not found (already deleted)." ;;
  *)
    echo "Could not delete the workflow (HTTP $status)." >&2
    echo "$result" | tail -n +2 | jq -r '.message // .error // empty' 2>/dev/null >&2 || true
    ;;
esac

CLI="widget/node_modules/.bin/port-plugins"
if [ -x "$CLI" ]; then
  "$CLI" delete "$PLUGIN_ID" && echo "Deleted plugin '$PLUGIN_ID'." || echo "Could not delete plugin '$PLUGIN_ID' (it may already be gone)." >&2
else
  echo "Run 'npm ci' in widget/ and then 'npm run plugins:delete' to remove the plugin."
fi

echo "Remember to delete the dashboard page you created (GUIDE.md, 'Clean up')."
