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

## Why two workflows for each change

A Port workflow can only replace a list, not append to it or take an item out of it. To add a team to a service, or remove one, without overwriting the other owners, each change is split in two:

- A **form** workflow only *stages* the change on the entity (`pending_swarm` to add, `pending_swarm_removal` to remove).
- An **event** workflow fires on that update, builds the new list from the current one plus or minus the staged value, writes it, and clears the staging field.

The Management dashboard lists any entity where staging did not finish, so a failed event workflow does not go unnoticed.

Removing a swarm from a service has one extra rule. `apply_pending_owner_removal` only runs if the service would still have at least one owner afterwards. If it would not, the workflow does not run, the staging field stays set, and the request shows on the Management dashboard. The swarm's parent team is never removed by this workflow, so removing a swarm cannot break the rule that a swarm's parent co-owns what the swarm owns.

**Retire swarm** is a single step. It sets `status` and `end_date` on the swarm and needs no staging, because it does not change a list. It does not take the swarm out of users' teams or services' owners. A workflow cannot loop over entities, so that is done with the removal forms.

## Data model

![Data model](data-model.png)

The pattern extends `_team`, `_user` and your service blueprint, and creates an `ownership_change` blueprint. Nothing built in is removed. [data-model.md](data-model.md#everything-the-pattern-adds) lists every property, relation and setting it adds, and describes each field, who writes and reads it, and the rules the data must keep.

Ownership is Port's built-in `team` field, not a relation: a service's `team` lists its owning teams and a user's `team` lists the teams they belong to.

The `github_login` property is used by the sample GitHub adapter. An adapter for another system reads whichever identifier that system uses.

## Workflows and audit

| Workflow | Kind | Purpose |
|---|---|---|
| `create_swarm` | Self-service form | Creates a swarm `_team` with a parent team |
| `add_user_to_swarm` | Self-service form | Adds a user to a swarm, keeping the user's existing teams |
| `apply_pending_swarm` | Event (on `_user` update) | Appends the staged swarm to the user's `team` list and clears `pending_swarm` |
| `add_swarm_to_service` | Self-service form | Stages a swarm on a service |
| `apply_pending_owner` | Event (on service update) | Appends the staged swarm and its parent to the service's owners and clears staging |
| `remove_user_from_swarm` | Self-service form | Stages a swarm to remove from a user. Only swarms are offered |
| `apply_pending_swarm_removal` | Event (on `_user` update) | Takes the staged swarm out of the user's `team` list, keeps their other teams, and clears `pending_swarm_removal` |
| `remove_swarm_from_service` | Self-service form | Stages a swarm to remove from a service. Only swarms are offered |
| `apply_pending_owner_removal` | Event (on service update) | Takes the staged swarm out of the service's owners, keeps the parent team and other owners, and clears staging. Does not run if no owner would be left |
| `retire_swarm` | Self-service form | Sets a swarm's `status` to `retired` and its `end_date` to today. Only active or planned swarms are offered |
| `log_service_owner_change` | Event | Writes an `ownership_change` record when a service's owners change |
| `log_user_team_change` | Event | Writes an `ownership_change` record when a user's teams change |

## Dashboards (optional)

| Page | Shows |
|---|---|
| Org Structure | People and their teams, services and owners, teams by kind |
| My Team | The signed-in user's teammates, and the services their teams own |
| Management | People in no team, services with no owner, and stuck user and service changes: adds or removals whose apply workflow did not finish |
| Ownership trail | All ownership changes, service owner changes, and team membership changes |
