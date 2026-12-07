# Port configuration

What the [dynamic ownership pattern](../README.md) creates in Port, and how to apply it. The [guide](../gettingstarted.md#3-apply-the-pattern) has the commands.

| Path | What it is |
|---|---|
| [`definitions/`](definitions) | The Port objects as JSON: blueprint additions, workflows, and dashboards. These files do not depend on any tool. An agent or a script can apply them through the Port API. |
| [`apply.sh`](apply.sh) | Applies the definitions with the Port CLI. It can create everything the pattern needs. |

## What apply.sh applies

`apply.sh` applies these files from [`definitions/`](definitions), in order. It supports `--dry-run`, `--with-pages`, and `--with-github-sync`. The last adds the two External Sync workflows from [`../adapters/github-sync/port-config`](../adapters/github-sync/port-config). It needs `GITHUB_ORG`, and reads `GITHUB_INTEGRATION_ID` (default `github-ocean`) and `SYNC_REPO` (default `ownership-sync`).

| Path in `definitions/` | Contents |
|---|---|
| `blueprints/team.json`, `user.json` | Properties, relation, mirror and aggregation added to the built-in `_team` and `_user` blueprints |
| `blueprints/service.additions.json` | Ensures Direct ownership on your service blueprint |
| `blueprints/service.minimal.json` | A minimal service blueprint, used only when you ask the script to create one |
| `blueprints/ownership_change.json` | The audit blueprint |
| `workflows/` | The eight workflows. The six forms are in the category "Dynamic Ownership", numbered 1 to 6 in the order you use them. The two audit workflows are in "Dynamic Ownership Trail". With `--with-github-sync`, two more are added in "Dynamic Ownership - External Sync" |
| `pages/` | The four dashboards, applied only with `--with-pages` |

`apply.sh` **merges** into the built-in `_team` and `_user` blueprints and into your service blueprint. It reads the current definition, adds what the pattern needs, and writes the result back. Existing properties, relations and ownership settings are kept. The `ownership_change` blueprint, the workflows and the pages are upserted.

## Requirements

- The [Port CLI](https://docs.port.io/) and `jq` on your path.
- Port client credentials.
- A service blueprint with **Direct ownership**. The script adds Direct ownership when the blueprint has none, and leaves any existing setting alone. If your blueprint uses Inherited ownership, the pattern will not work.

## Variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT_CLIENT_ID`, `PORT_CLIENT_SECRET` | required | Port credentials |
| `PORT_API_URL` | `https://api.port.io/v1` | Port API, including `/v1`. Use `https://api.us.port.io/v1` for a US organization |
| `SERVICE_BLUEPRINT` | `service` | Blueprint that swarms are linked to |
| `CREATE_SERVICE_BLUEPRINT` | `false` | Set to `true` to create the service blueprint if it does not exist. Only for new or sandbox organizations |
| `REQUESTOR_TEAMS` | none | Comma-separated team identifiers that can run the forms, in addition to the Admin role |

## Notes

- **Order matters.** Blueprints are applied before workflows, and workflows before pages, because each refers to the one before.
- **Workflow order and icons.** Port has no ordering field for workflows, and its API lists them alphabetically by identifier. So each identifier starts with its position (`s1_create_swarm`, `s2_add_user_to_swarm`, and so on), and each form's title starts with the same number (`1. Create swarm`, `2. Add user to swarm`). The audit workflows have no number in their title. Each workflow has its own icon. The six forms share the category "Dynamic Ownership", and the two audit workflows share "Dynamic Ownership Trail". Port limits a category to 40 characters. The icons come from [Port's built-in icon list](https://docs.port.io/context-lake/data-model/setup-blueprint/overview/#full-icon-list).
- **Pages are optional.** Port validates each page definition when it is written. Apply the pages in a sandbox organization before production.
- **Placeholders.** The JSON files use `__SERVICE_BLUEPRINT__` for the service blueprint identifier. The script replaces it. If you apply the files some other way, replace it yourself.
- **Apply without the CLI.** The files in `definitions/` can be applied through the Port API. The guide covers this under [Apply without the Port CLI](../gettingstarted.md#apply-without-the-port-cli).
