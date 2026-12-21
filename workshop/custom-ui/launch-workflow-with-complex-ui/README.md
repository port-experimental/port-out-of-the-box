# Launch a workflow from a custom UI

Build a custom widget that gives developers a richer interface than a standard
self-service form, starts a Port workflow from it, and follows the run to the end.

You work through it on your own, in a sandbox Port organization, in about 45 to 60
minutes. The setup steps are in [GUIDE.md](GUIDE.md). This page explains what you are
building and why.

## The problem

Self-service forms are a good default, and most users are happy with them. They get
awkward when the input is structured. Picking a service's target environments and
regions from a grid, with some combinations invalid, is hard to express as a list of
fields. Some developers also want more than a form: shortcuts, selection rules and a
view of what happened after they click Run.

Port lets you build that interface yourself and place it on a dashboard page, next to
the built-in widgets.

## What you build

A **Workflow Launcher** widget with three parts:

- A **tenant picker**: an environment × region grid with quick selections ("All
  preprod", "Prod only"), row and column toggles, and a rule that disables regions a
  change does not support.
- A **start button** that runs a Port workflow with the picked service, change and
  targets as its inputs.
- A **run console** that follows the run and shows each step's status and the run
  summary.

Behind it is a small demo workflow, `demo_multi_tenant_change`, that takes those inputs
and writes them into the run summary. It has no side effects, so you can run it as often
as you like.

<!-- SCREENSHOT: docs/images/05-widget-in-port.png -->

## How it works

**Pages are dashboards made of widgets.** Port ships built-in widgets such as tables,
charts and markdown. When they are not enough you can add your own **custom widget**.

**A custom widget is a small web app that Port hosts for you.** You build it with the
tools you like (this one uses React and TypeScript) into a single HTML file and upload it
with the Port plugins CLI. Port shows it in an iframe on a page. It cannot reach into the
rest of the Port page; Port and the widget exchange messages through the browser's
`postMessage`, wrapped by the `@port-labs/plugins-sdk` package.

**The widget calls Port's API with credentials Port gives it.** Port injects
authentication and context (such as the page and user) into the widget, so it needs no
secret of its own. In this project the widget reads a token and the API base URL from the
SDK, starts a run with `POST /v1/workflows/{id}/runs`, and polls
`GET /v1/workflows/runs/{id}`. Never put a client secret in widget code: it ships to the
browser.

### How the data gets from the widget to the workflow

![How the widget starts a Port workflow](docs/images/data-flow.svg)

The widget never talks to the workflow directly. It sends the form values to Port's API,
and the workflow's trigger node hands them on to the rest of the run:

1. **The widget collects the values.** The service, the change, the selected tenants and
   the notes are gathered into one object. The tenant picker's selection becomes a plain
   list of strings, such as `["preprod-CAC", "preprod-EUS"]`.
2. **The widget calls Port's API.** `startRun` in [`widget/src/api.ts`](widget/src/api.ts)
   sends `POST /v1/workflows/demo_multi_tenant_change/runs?trigger_node=trigger` with the
   header `Authorization: Bearer <token>` and the body
   `{ "inputs": { "service": "...", "change": "...", "targets": [...], "notes": "..." } }`.
   The workflow identifier is set in [`widget/src/config.ts`](widget/src/config.ts), which
   is why it must match exactly.
3. **The trigger node defines what is accepted.** In
   [`port-config/workflow.json`](port-config/workflow.json) the `trigger` node declares the
   inputs (`service`, `change`, `targets`, `notes`), and Port validates the request
   against them. The widget supplies the same values the built-in form would.
4. **Later nodes read the values from the trigger.** The `summarise` node refers to them
   as `{{ .outputs.trigger.service }}`, `{{ .outputs.trigger.targets | join(", ") }}` and
   so on.
5. **The widget follows the run.** The POST returns a run identifier. The widget polls
   `GET /v1/workflows/runs/{id}` and shows the status until the run finishes.

The call is made with the signed-in user's token, so the trigger node's permissions
apply. The run page showed the signed-in user as "Triggered by" in the one organization
this was tested in, so check that in yours.

**The widget can be written in any front-end stack.** It runs in the browser, so what
matters is that it builds to a static bundle (HTML, JavaScript or WebAssembly), not which
language you wrote it in. React, Vue, Svelte, plain JavaScript or a language that compiles
to WebAssembly should all work, as long as the result is a single HTML file that does the
same `postMessage` handshake and API calls. Server-side code cannot run inside the
iframe. This workshop only uses React and TypeScript. Other stacks, the bundle size limit,
and which outside hosts a widget may call (browser CORS rules and Port's iframe
restrictions) are not tested here.

**There is a lifecycle, so a widget cannot change Port behind your back.** An admin
uploads the widget, which registers it as a *plugin*, and then places it on a page. It
runs only where it was put, inside its own frame.

See [Plugins](https://docs.port.io/interface-builder/port-interface/plugins/) in the Port
docs for the full picture.

## Requirements

- A **sandbox Port organization** where you have **admin** rights. Uploading a plugin
  needs admin permissions. Do not use a production organization.
- Port **client ID and client secret** for that organization, and to know whether it is
  in the EU or US region.
- Node.js 20 or later, Git, `curl` and `jq`.

The prerequisite checklist is in [GUIDE.md](GUIDE.md#prerequisites).

## What is in this folder

| Path | What it is |
|---|---|
| [`GUIDE.md`](GUIDE.md) | Step-by-step setup, with a prompt for a coding agent |
| [`widget/`](widget) | The widget source, and the built file in `widget/dist/index.html` |
| [`port-config/`](port-config) | The demo workflow as JSON |
| [`scripts/`](scripts) | Apply the workflow, verify your setup, clean up |
| [`docs/images/`](docs/images) | Screenshots used in the guide |
| [`.github/`](.github) | Optional CI that typechecks and builds the widget |

## Limits and what is not covered

- The tenants (environments, regions, services) are demo data in
  [`widget/src/config.ts`](widget/src/config.ts), not read from your catalog.
- The workflow is a stand-in. It records the request but does not change any
  infrastructure.
- The widget only starts a run and watches it. It does not take over steps that pause
  for human input. The guide's last section outlines how you could extend it.
- A custom widget gets its own area on a page. It does not replace Port's built-in
  screens or the standard action form.
- Verified: the widget running in Port, the build, and the workflow, in one
  organization. Not yet verified: US-region organizations, and the
  `apply-workflow.sh` and `cleanup.sh` scripts against a live organization.

## Disclaimer

This material is provided "as is", without warranty or support, and is meant for
learning in a sandbox. See the repository [LICENSE](../../../LICENSE). "Port" and the
Port logo are trademarks of Port.io; the license does not grant rights to use them.
