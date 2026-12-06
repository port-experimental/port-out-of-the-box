# Port configuration

What this workshop creates in Port, as JSON.

| File | What it is |
|---|---|
| [`workflow.json`](workflow.json) | The `demo_multi_tenant_change` workflow. A self-service trigger takes a service, a change type, a list of target tenants and optional notes. A `SUMMARY` node then writes the request into the run summary. It has no side effects, so it is safe to run repeatedly. |

The widget in [`../widget`](../widget) starts this workflow and follows the run.
The workflow identifier lives in two places that must match: `identifier` in
`workflow.json`, and `WORKFLOW_ID` in
[`widget/src/config.ts`](../widget/src/config.ts).

Apply it with [`scripts/apply-workflow.sh`](../scripts/apply-workflow.sh), or paste it
into the Workflows page by hand (see [GUIDE.md](../GUIDE.md), step 5).

The dashboard page that hosts the widget is created in the Port UI (GUIDE.md, step 7),
so there is no page JSON here.
