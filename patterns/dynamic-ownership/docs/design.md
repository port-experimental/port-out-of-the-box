# Dynamic ownership: design

Reference for how the pattern is built. The [pattern README](../README.md) explains what it is and its limits. The [getting started guide](../gettingstarted.md) walks through it in a sandbox.

## The ownership model

![How ownership changes dynamically](how-ownership-changes.png)

| Piece | Stays the same | Changes |
|---|---|---|
| Downstream ownership file, for example `CODEOWNERS` | Points at the owner group `owners-<repo>` | Never edited |
| Downstream owner group, for example GitHub team `owners-<repo>` | Name, and the fact that it exists | Its members, kept in sync with Port by the adapter |
| Port teams and service owners | Long-lived domain teams | Swarms come and go |

A swarm always has exactly one **parent domain team**, and that parent co-owns every service the swarm owns. Domain teams own services for the long term. Swarms add temporary, focused ownership on top.

## Why each form workflow reads before it writes

Port's `UPSERT_ENTITY` replaces an entity's `team` list — it does not have a built-in "append" or "remove" mode. Earlier iterations staged changes in `pending_swarm` properties and processed them in separate `ENTITY_UPDATED` event workflows, which added extra schema fields and risked overwriting staged values when two form runs overlapped.

Instead, each self-service form workflow performs the whole read-modify-write in a single run:

1. An HTTP (`WEBHOOK`) node reads the target entity from Port's API (`GET {{ .port.apiUrl }}/v1/blueprints/<blueprint>/entities/<id>`), which Port authenticates automatically.
2. For `s3_add_swarm_to_service`, a second HTTP call searches `_team` for all selected swarms (`POST {{ .port.apiUrl }}/v1/blueprints/_team/entities/search`) so it can pull every swarm's `parent_team` in one request.
3. An `UPSERT_ENTITY` node computes the updated `team` array in JQ — merging in `(current_teams + swarms)` or subtracting `(current_teams - swarms)` — and writes it back. Because JQ operates on arrays, every add/remove form accepts **one or more swarms** in a single submission, filtered to `team_kind = swarm` (and `status != retired` on the add forms).

Removing swarms from a service has one extra guard. After reading the service's current owners, a `CONDITION` node checks whether `(current_teams - swarms)` still has at least one team. If it does not, the workflow skips the upsert and writes a run summary explaining why the removal was refused. Because each swarm's parent team is long-lived and excluded from the `Swarms` picker, removing swarms never strips a parent team.

**Retire swarm** is a single `UPSERT_ENTITY` step. It sets `status` to `retired` and `end_date` to today. It does not take the swarm out of users' teams or services' owners — a Port workflow cannot loop over arbitrary entities, so cleanup uses the removal forms.

## Data model

![Data model](data-model.png)

The pattern extends `_team`, `_user` and your service blueprint, and creates an `ownership_change` blueprint. Nothing built in is removed, and no staging fields are needed on `_user` or on your service blueprint. [data-model.md](data-model.md#everything-the-pattern-adds) lists every property, relation and setting it adds, and describes each field, who writes and reads it, and the rules the data must keep.

Ownership is Port's built-in `team` field, not a relation: a service's `team` lists its owning teams and a user's `team` lists the teams they belong to.

The `github_login` property is used by the sample GitHub adapter. An adapter for another system reads whichever identifier that system uses.

## Workflows and audit

| Workflow | Kind | Purpose |
|---|---|---|
| `s1_create_swarm` | Self-service form | Creates a swarm `_team` with a parent team |
| `s2_add_user_to_swarm` | Self-service form | Reads the user's current teams and appends one or more non-retired swarms |
| `s3_add_swarm_to_service` | Self-service form | Reads the service's owners and the selected swarms, then appends the swarms and their parent teams |
| `s4_remove_user_from_swarm` | Self-service form | Reads the user's current teams and removes one or more swarms |
| `s5_remove_swarm_from_service` | Self-service form | Reads the service's owners and removes one or more swarms, keeping parent teams and other owners; refuses if no owner would remain |
| `s6_retire_swarm` | Self-service form | Sets a swarm's `status` to `retired` and its `end_date` to today. Only active or planned swarms are offered |
| `s7_log_service_owner_change` | Event (on service update) | Writes an `ownership_change` record when a service's owners change |
| `s8_log_user_team_change` | Event (on `_user` update) | Writes an `ownership_change` record when a user's teams change |

## Dashboards (optional)

| Page | Shows |
|---|---|
| Org Structure | People and their teams, services and owners, teams by kind |
| My Team | The teammates of the viewer's teams, and the services those teams own. A page filter selects the viewer's teams, and the viewer can change it |
| Management | People in no team and services with no owner |
| Ownership trail | All ownership changes, service owner changes, and team membership changes |
