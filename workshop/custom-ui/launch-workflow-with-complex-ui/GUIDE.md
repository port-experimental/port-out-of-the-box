# Guide: launch a workflow from a custom UI

How to set up and run this workshop. Read the [README](README.md) first for what you are
building and why. Work in a **sandbox** Port organization.

Steps 3 and 4 need no Port account. Steps 5 to 8 create things in your organization;
[Clean up](#clean-up) removes them.

## Implement with AI

If you use a coding agent (Claude Code, Cursor or similar), you can hand it the prompt
below instead of working through the steps yourself. Run it from the cloned repository.

```text
Read workshop/custom-ui/launch-workflow-with-complex-ui/README.md and GUIDE.md, and the
files in that folder. Set up the workshop in my Port sandbox organization by following
the steps in the guide.

Rules:
- Ask me for any input you need (region, whether I am an admin) instead of guessing.
- Work only in a sandbox organization. Ask me to confirm this before you change anything.
- Before each step that creates something in Port (steps 5, 6 and 7), tell me what it
  will create and wait for my go-ahead.
- Never write credentials into files or into this conversation. Use the environment
  variables PORT_CLIENT_ID and PORT_CLIENT_SECRET that are already set in my shell.
- Do not apply anything to an existing organization other than the sandbox, and do not
  change existing blueprints, workflows or pages.
- When you finish, run ./scripts/verify.sh --run and show me the result, then tell me
  how to clean up.
```

The agent needs a shell. The [Port MCP server](https://docs.port.io/agent-management/port-mcp-server/overview/)
is optional: it lets the agent inspect your organization, but this workshop does not
require it.

## Prerequisites

What you need before you start.

**Port**
- A sandbox organization where you are an **admin**.
- Your **client ID** and **client secret** (in Port, open the **...** menu, then
  **Credentials**).
- Your region: EU (`app.port.io`) or US (`app.us.port.io`).

**Tools**
- Node.js 20 or later (`node -v`). A `.nvmrc` is in `widget/`.
- Git, `curl` and `jq`.

## Inputs

| Input | Where it comes from | Default |
|---|---|---|
| `PORT_CLIENT_ID` | Port, **...** menu → **Credentials** | none |
| `PORT_CLIENT_SECRET` | the same place | none |
| `PORT_BASE_URL` | Only for the scripts in `scripts/`. EU: `https://api.port.io`. US: `https://api.us.port.io` | EU |

## Steps

After step 1, run every command from the project folder unless a step says otherwise.

### 1. Get the code

```bash
git clone https://github.com/port-experimental/port-out-of-the-box.git
cd port-out-of-the-box/workshop/custom-ui/launch-workflow-with-complex-ui
```

**You should see:** the folders listed in the README (`widget`, `port-config`, `scripts`,
and so on).

### 2. Set your credentials

Put your credentials in environment variables in your shell. Do not write them to a file
that you commit.

```bash
export PORT_CLIENT_ID="your-client-id"
export PORT_CLIENT_SECRET="your-client-secret"
```

If your organization is in the **US** region, also set the API address for the scripts:

```bash
export PORT_BASE_URL="https://api.us.port.io"
```

The widget upload tool (`port-plugins`) reads the same two variables. It asks for the
region through its own setting: run `npx port-plugins config` inside `widget/` after step
3 and choose US if that is your region (the tool's default is EU).

Check what you have so far:

```bash
./scripts/verify.sh
```

**You should see:** `PASS` for Node and for "Port accepted the credentials". The
workflow and widget upload show `NOT YET`, because you create them in steps 5 and 6.

### 3. Run the widget locally

Outside Port, the widget runs against a simulated Port, so you can try the interface
without touching your organization.

```bash
cd widget
npm ci
npm run dev
```

Open http://localhost:9000. Click **All preprod**, then **Start workflow**. Stop the
server with Ctrl+C when you are done, and leave `widget/` open for the next steps.

**You should see:** a grid of environments and regions. Choosing **Add Cosmos DB** as the
change greys out the JPE column. After you start a run, a panel shows the steps, and
after about four seconds the run shows `SUCCESS`.

![The widget running locally: service and change dropdowns, quick selections, and an environment by region grid](docs/images/initial-widget-screen.png)

### 4. Read the code (10 minutes)

You do not need to change anything. These are the parts that matter.

| File | What to look for |
|---|---|
| [`widget/src/config.ts`](widget/src/config.ts) | `WORKFLOW_ID`: the workflow this widget starts. Also the demo environments, regions and change types, including the region a change does not support. |
| [`widget/src/api.ts`](widget/src/api.ts) | The widget's only link to Port: every call to Port's API is here. `startRun` starts the workflow and returns the run's ID, and `getRun` fetches that run's status. In Port, the base URL and token come from Port; locally, a mock replaces them. |
| [`widget/src/hooks/usePostMessageData.ts`](widget/src/hooks/usePostMessageData.ts) | How the widget gets the token and API base URL from the SDK, and applies Port's theme. |
| [`widget/src/hooks/useRunPolling.ts`](widget/src/hooks/useRunPolling.ts) | Polling a run every 2 seconds until it is `COMPLETED`. |
| [`widget/src/App.tsx`](widget/src/App.tsx) | All hooks run before any early return. Port delivers the token after the first paint, so a hook placed after a "waiting for token" return would change the hook count and blank the widget. |

### 5. Create the workflow in Port

The widget starts a workflow called `demo_multi_tenant_change`. Create it in one of two
ways.

**With the script** (from the project folder):

```bash
cd ..
./scripts/apply-workflow.sh
```

**Or in the UI:**

1. In Port, open **Workflows** and click **+ Workflow**.
2. In the **Create new workflow** form, enter the name `Demo: multi-tenant change` and
   the identifier `demo_multi_tenant_change`, then confirm. The name is only a label, but
   the identifier must be exactly this: the widget finds the workflow by it.
3. Open the JSON editor (the `{...}` button), replace the contents with
   [`port-config/workflow.json`](port-config/workflow.json), and apply the changes.

**You should see:** a workflow named "Demo: multi-tenant change" on the Workflows page.

![The "Demo: multi-tenant change" workflow card on the Workflows page](docs/images/workshop-widget.png)

### 6. Build and upload the widget

```bash
cd widget
npm run build
npm run upload
```

`npm run build` regenerates `dist/index.html`. A built copy is committed, so the upload
also works without building. `npm run upload` runs `port-plugins upload` with the plugin
identifier `workflow-launcher`. It needs the admin credentials from step 2 and uses
`--upsert`, so running it again updates the widget.

```bash
npm run plugins:list
```

**You should see:** `workflow-launcher` in the list, and also in Port under
**Settings → Plugins**.

![The workflow-launcher plugin in Port's Plugins Manager](docs/images/workflow-launcher-plugin.png)

### 7. Add the widget to a dashboard

1. In Port, create a dashboard page (menu labels may differ slightly between Port
   versions; look for **+ New** and then **Dashboard page**). Call it "Workflow Launcher".
2. On the page, choose **Add widget → Custom widget**.
3. Select the **Workflow Launcher** plugin, give the widget a title, and save.
4. Make the widget row tall enough to show the grid (about 600 px).

**You should see:** the widget on the page, showing the service and change dropdowns and
the grid. If it shows only "Waiting for Port context…", see
[Troubleshooting](#troubleshooting).

![The Workflow Launcher dashboard page with the custom widget showing the tenant picker](docs/images/workflow-launcher-in-ui.png)

### 8. Run it

1. In the widget, choose a service and a change, click **All preprod**, and click
   **Start workflow**.
2. Watch the run panel until it shows `SUCCESS`.

![The widget showing the completed run with status SUCCESS and the change request summary](docs/images/completed-run-ui.png)

3. In Port, open **Workflows**, click **Runs history**, and open the newest run of
   "Demo: multi-tenant change".
4. On the run page, click the **Summarise request** step (1), then **See details** next to
   **Outputs** (2).

![The workflow run page in Port: the Summarise request step selected and its Outputs link highlighted](docs/images/view-workflow-output.png)

**You should see:** the step's output, which lists your service, change and every tenant
you picked. This is the example from the screenshots:

```json
{
  "summary": "## Change request\n\n- **Service:** claims-scoring\n- **Change:** scale_out\n- **Targets (4):** preprod-CAC, preprod-EUS, preprod-FRC, preprod-JPE\n- **Notes:** "
}
```

In the same panel, check **Triggered by**. In our test it showed the user signed in to
Port, which tells you the widget's token carries that user's identity. Check it in your
own organization.

## Verify

From the project folder:

```bash
./scripts/verify.sh --run
```

**Expected:** all checks pass. `--run` requires the workflow and the widget upload to
exist, then starts the workflow once, with no widget involved, and waits for it to finish. If a check fails, the script prints what to fix.

## Clean up

Remove what the workshop created:

```bash
./scripts/cleanup.sh
```

It deletes the workflow (and its run history) and the uploaded widget after you confirm.
Then delete the dashboard page you created by hand, in Port.

## Troubleshooting

| Symptom | Likely cause | What to do |
|---|---|---|
| Widget shows only "Waiting for Port context…" | You opened it outside Port, or Port has not sent the token yet | Open the dashboard page in Port, not `localhost`. Reload once. |
| Widget area is blank, with no error | The widget row is too short, or a React hook error | Make the row about 600 px tall. Check the browser console (right-click the page, **Inspect**, **Console**). |
| **Start workflow** says the request failed (403) | Your role cannot run the workflow trigger | Run it as an admin, or change `permissions` in `port-config/workflow.json` and re-apply it. |
| **Start workflow** says "not found" (404) | The workflow does not exist, or its identifier differs from `WORKFLOW_ID` in `widget/src/config.ts` | Run `./scripts/verify.sh`. If you rename the workflow, rebuild and re-upload the widget. |
| Upload fails with 401 or 403 | Not an admin, wrong credentials, or the wrong region | Check step 2. For US, run `npx port-plugins config` and choose US. |
| `verify.sh` says Port rejected the credentials | Wrong values, or `PORT_BASE_URL` points at the wrong region | Re-check the credentials and set `PORT_BASE_URL` for your region. |
| The run panel stays on `STARTING` | The run status call failed | Open the browser console and look for the logged "Port API error". |

## Going further

The widget only starts and watches a run. A workflow can also pause for a person with an
**input node**, for example an approval, and Port's API lets a client answer it:

- While the run waits, its status is `WAITING_FOR_INPUT`, and the paused node's run
  includes the evaluated form and buttons in `output.evaluatedConfig`.
- To answer, call `POST /v1/workflows/nodes/runs/{node_run_identifier}/responses` with a
  `buttonIdentifier` and any form `inputs`. Only configured responders can answer, and each
  responder can answer once.
- Responders can be given by role (for example `"roles": ["Admin"]`), which works in a
  single-user sandbox.

As an exercise, add an approval node to the workflow and extend `RunPanel` to show the
buttons and send the response. This has not been built here, so treat the references as
a starting point and check them against the
[input node docs](https://docs.port.io/workflows/build-workflows/nodes/input/).

Other ideas: read the tenants from your catalog instead of `config.ts`, or let each
tenant have its own input values.
