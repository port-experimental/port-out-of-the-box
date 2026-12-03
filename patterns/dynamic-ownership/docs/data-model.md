# Dynamic ownership: data model

Reference for the data the pattern adds to a Port organization, and how each field is used. The [design notes](design.md) explain why the workflows are built the way they are. The [getting started guide](../gettingstarted.md) walks through the pattern in a sandbox.

![Data model](data-model.png)

The pattern adds properties and relations to three existing blueprints and creates one new blueprint. It removes nothing.

| Blueprint | Role in the pattern | Changed by the pattern |
|---|---|---|
| `_team` (built in) | Holds both long-lived teams and swarms | Extended |
| `_user` (built in) | The people. Their `team` list says which teams they belong to | Extended |
| your service blueprint | The thing that is owned. Its `team` list says which teams own it | Extended |
| `ownership_change` | One row per change, for the audit trail | Created |

## Everything the pattern adds

Every property, relation and setting the pattern adds, in one table. The sections below describe each blueprint in more detail, including who writes and reads each field.

| Blueprint | Name | Kind | Explanation |
|---|---|---|---|
| `_team` | `team_kind` | Property (`swarm` or `long_lived`) | The only thing that makes a team a swarm. Existing teams count as long-lived. The removal and retire forms list only swarms, and the adapter reads it. |
| `_team` | `status` | Property (`planned`, `active`, `retired`) | Where a swarm is in its life. `create_swarm` sets `planned`, and `retire_swarm` sets `retired` and hides it from the forms. |
| `_team` | `period` | Property (string) | The quarter or period a swarm covers, for example `2026Q4`. It is free text and is part of the swarm's identifier. |
| `_team` | `start_date` | Property (string) | When the swarm starts. No workflow sets it, so enter it by hand if you want it. |
| `_team` | `end_date` | Property (string) | When the swarm ended. `retire_swarm` sets it to today. |
| `_team` | `parent_team` | Relation to `_team`, one, optional | The domain team a swarm belongs to. Every swarm has exactly one, and long-lived teams leave it empty. This is how the parent ends up co-owning services. |
| `_team` | `parent_team_name` | Mirror property: `parent_team.$title` | The parent's display name. It is for dashboards only. |
| `_team` | `size` | Aggregation: count of `_user` whose `team` includes this team | Number of members, shown on dashboards. |
| `_user` | `github_login` | Property (string) | The identifier the example GitHub adapter uses to manage team membership. Another adapter would read a different identifier. |
| `_user` | `pending_swarm` | Property (string), staging | The swarm to add. `add_user_to_swarm` sets it and `apply_pending_swarm` clears it. It is empty when nothing is in flight. |
| `_user` | `pending_swarm_removal` | Property (string), staging | The swarm to remove. `remove_user_from_swarm` sets it and `apply_pending_swarm_removal` clears it. It is empty when nothing is in flight. |
| Service blueprint | Direct ownership | Blueprint setting | Gives the service Port's built-in `team` field, the list of owning teams. The workflows write that list directly, so Inherited ownership does not work. |
| Service blueprint | `pending_swarm` | Relation to `_team`, one, optional, staging | The swarm to add as an owner. `add_swarm_to_service` sets it and `apply_pending_owner` clears it. It is a relation, unlike on `_user`, so the next row can follow it to the parent. |
| Service blueprint | `pending_swarm_parent` | Mirror property: `pending_swarm.parent_team.$identifier` | The parent team's identifier. It is how the event workflow finds the parent to add alongside the swarm, without anyone typing it. |
| Service blueprint | `pending_swarm_removal` | Property (string), staging | The swarm to remove from the owners. `remove_swarm_from_service` sets it and `apply_pending_owner_removal` clears it. It is empty when nothing is in flight. |
| `ownership_change` (new) | `entity` | Property (string) | Identifier of the service, team or user that changed. |
| `ownership_change` (new) | `entity_type` | Property (`service`, `team`, `user`) | Which kind of entity changed. |
| `ownership_change` (new) | `change_type` | Property (`owning_team`, `membership`, `parent_team`) | What kind of change it was. |
| `ownership_change` (new) | `before`, `after` | Properties (string) | The value before and after the change. |
| `ownership_change` (new) | `changed_by`, `changed_at` | Properties (string, date-time) | Who made the change and when. |
| `ownership_change` (new) | `source` | Property (`ui`, `action`, `workflow`) | How the change was made. |
| `ownership_change` (new) | `approved_by`, `self_approved`, `reason` | Properties (string, boolean, string) | Approval and justification details. The current workflows do not fill them in, so they are there for an approval step to use. |

The three `pending_*` fields are **staging fields**. They hold a value only between a form and its event workflow. A workflow cannot append to a list or remove from it, so a form stages the swarm, and the event workflow builds the new `team` list and clears the field. A staging field that stays set means an apply step did not finish, and the Management dashboard lists it.

## The core idea

Two lists carry all of the ownership information. Both are Port's built-in `team` field, not relations.

- **`<service>.team`** is the list of teams that own the service. It exists because the service blueprint has **Direct ownership**.
- **`_user.team`** is the list of teams a user belongs to.

A user owns a service when their `team` list and the service's `team` list share a team. The adapter uses exactly this rule to decide who gets access downstream.

Everything else in the data model supports changing those two lists safely: a swarm is a team with some extra fields, staging fields let a form hand a value to an event workflow, and `ownership_change` records what happened.

## `_team`

A swarm is a `_team` entity with `team_kind = swarm`. A domain team is a `_team` entity with `team_kind = long_lived`, which is the default, so existing teams count as long-lived without any change.

| Property | Type | Written by | Read by | Notes |
|---|---|---|---|---|
| `team_kind` | `swarm` or `long_lived`, default `long_lived` | `create_swarm` sets `swarm` | Forms that list only swarms (`remove_user_from_swarm`, `remove_swarm_from_service`, `retire_swarm`). The adapter. Org Structure page | The only property that makes a team a swarm |
| `status` | `planned`, `active`, `retired`, default `active` | `create_swarm` sets `planned`. `retire_swarm` sets `retired` | `retire_swarm` hides retired swarms | See [Fields no workflow sets](#fields-no-workflow-sets) |
| `period` | string, for example `2026Q4` | `create_swarm` | Org Structure page | Free text. Nothing checks the format |
| `start_date` | string | Nobody | Org Structure page | Set it by hand if you want it |
| `end_date` | string, `YYYY-MM-DD` | `retire_swarm` sets it to today | Org Structure page | |
| `parent_team` | relation to `_team`, single, optional | `create_swarm` | `apply_pending_owner` (through the mirror below). The adapter | A swarm has exactly one. Long-lived teams leave it empty |
| `parent_team_name` | mirror of `parent_team.$title` | Calculated | Dashboards | For display |
| `size` | aggregation: count of `_user` entities whose `team` list contains this team | Calculated | Dashboards | Counts members, not services |

`create_swarm` builds the swarm's identifier and title from its inputs:

- Identifier: `swarm-<name>-<period>`, lower case, with each run of characters other than letters and digits turned into a single `-`. For example, `Payments Q4 push` and `2026Q4` give `swarm-payments-q4-push-2026q4`.
- Title: `<name> swarm <period>`.

Because the identifier comes from the name and period, running **Create swarm** again with the same name and period updates the existing swarm instead of creating a second one. It resets `status` to `planned` and the parent team to the one you chose.

`create_swarm` also sets the built-in `type` property to `team`.

## `_user`

The built-in `_user` blueprint keeps everything it has. The pattern adds three string properties.

| Property | Written by | Read by | Notes |
|---|---|---|---|
| `github_login` | A person, or an SSO or integration mapping | The example GitHub adapter | Only the adapter uses it. Another adapter reads whatever identifier its system uses. A user without it is skipped by the adapter and listed in its summary |
| `pending_swarm` | Set by `add_user_to_swarm`. Cleared by `apply_pending_swarm` | `apply_pending_swarm` | Staging field. Empty in normal operation |
| `pending_swarm_removal` | Set by `remove_user_from_swarm`. Cleared by `apply_pending_swarm_removal` | `apply_pending_swarm_removal` | Staging field. Empty in normal operation |

Both staging fields hold the identifier of a swarm as plain text. They are not relations.

## Your service blueprint

The blueprint can have any identifier. The pattern needs these additions to it.

| Addition | Type | Written by | Read by | Notes |
|---|---|---|---|---|
| Direct ownership | blueprint setting | You, or `apply.sh` | Everything | Gives the blueprint its `team` list. The workflows write that list directly, so Inherited ownership does not work |
| `pending_swarm` | relation to `_team`, single | Set by `add_swarm_to_service`. Cleared by `apply_pending_owner` | `apply_pending_owner` | Staging field. Empty in normal operation. A relation here, unlike on `_user`, so that the next property can follow it to the parent |
| `pending_swarm_parent` | mirror of `pending_swarm.parent_team.$identifier` | Calculated | `apply_pending_owner` | How the workflow finds the parent team without anyone typing it |
| `pending_swarm_removal` | string | Set by `remove_swarm_from_service`. Cleared by `apply_pending_owner_removal` | `apply_pending_owner_removal` | Staging field. Empty in normal operation |

## `ownership_change`

One entity per change, with no relations. Two workflows write it: `log_service_owner_change` when a service's `team` list changes, and `log_user_team_change` when a user's `team` list changes. Each uses the workflow run identifier as the entity identifier, so one run writes one row.

| Property | Type | What the logging workflows put in it |
|---|---|---|
| `entity` | string | Identifier of the service or user that changed |
| `entity_type` | `service`, `team`, `user` | `service` or `user` |
| `change_type` | `owning_team`, `membership`, `parent_team` | `owning_team` for a service, `membership` for a user |
| `before` | string | The `team` list before, joined with `, ` |
| `after` | string | The `team` list after, joined with `, ` |
| `changed_by` | string | The `updatedBy` of the entity update. For changes made by the apply workflows this is likely the workflow's identity, not the person who submitted the form. Not yet confirmed in a live organization |
| `changed_at` | date-time | The time the logging workflow ran |
| `source` | `ui`, `action`, `workflow` | Always `workflow` |
| `approved_by`, `self_approved`, `reason` | string, boolean, string | Nothing. Reserved for an approval step |

The logs fire on any change to the list, whoever made it. A person who edits a service's owners by hand also gets a row.

## How the data changes

This follows one swarm through the model. The example is a swarm `swarm-demo-2026q4` with parent `payments` (a long-lived team), a user `alice`, and a service `payments_api` owned by `payments`.

| Step | `_team` swarm | `alice` | `payments_api` | `ownership_change` |
|---|---|---|---|---|
| **Create swarm** | Created: `team_kind = swarm`, `status = planned`, `parent_team = payments` | | | |
| **Add user to swarm**, staged | | `pending_swarm = swarm-demo-2026q4` | | |
| `apply_pending_swarm` | | `team` gains the swarm. `pending_swarm` is empty | | One row, `user`, `membership` |
| **Add swarm to service**, staged | | | `pending_swarm` = the swarm. `pending_swarm_parent = payments` | |
| `apply_pending_owner` | | | `team` is `payments` plus the swarm. `pending_swarm` is empty | One row, `service`, `owning_team` |
| **Remove user from swarm**, staged | | `pending_swarm_removal` = the swarm | | |
| `apply_pending_swarm_removal` | | `team` loses the swarm. Other teams stay | | One row, `user`, `membership` |
| **Remove swarm from service**, staged | | | `pending_swarm_removal` = the swarm | |
| `apply_pending_owner_removal` | | | `team` loses the swarm. `payments` stays | One row, `service`, `owning_team` |
| **Retire swarm** | `status = retired`, `end_date` = today | Unchanged | Unchanged | |

Each staging write also fires the update event the apply workflows listen for, and each apply workflow clears the staging field in the same write that changes the list, so a finished change never leaves a value behind.

## Rules the data must keep

1. **A swarm has one parent.** The `parent_team` relation holds a single team. **Create swarm** sets it, and running it again with the same name and period replaces it. Nothing adds a second parent.
2. **A parent co-owns what its swarm owns.** `apply_pending_owner` adds the swarm and its parent together, and `apply_pending_owner_removal` takes out only the swarm. The adapter fails if a service lists a swarm without that swarm's parent.
3. **Lists are appended to or reduced by one value, never replaced.** Existing owners and existing teams stay.
4. **A service never loses its last owner through a removal.** The removal workflow does not run if the list would be empty.
5. **Staging fields are empty when nothing is in flight.** A value that stays set means its apply workflow did not finish. The Management page lists these.

Rule 2 depends on the workflows, not on Port. Editing a service's owners by hand, or in an integration mapping, can break it, and the adapter will refuse to sync until it is fixed.

## Fields no workflow sets

These exist in the model but nothing in the pattern writes them. They are not defects, but a demo should not rely on them.

- `_team.status = active`. `create_swarm` sets `planned`, and no workflow moves a swarm to `active`. Set it by hand, or add a workflow. Only `retired` is ever set by a workflow. Nothing reads `status` to grant or remove access.
- `_team.start_date`.
- `ownership_change.entity_type = team` and `change_type = parent_team`. No workflow logs a change to a team or to its parent.
- `ownership_change.approved_by`, `self_approved` and `reason`, and any `source` other than `workflow`.

## Things to know before a demo

- **The forms are not all restricted to swarms.** `add_user_to_swarm` and `add_swarm_to_service` list every team, and they accept a retired swarm. The removal forms list only swarms. Adding a long-lived team to a service this way gives it no parent, so only that team is added.
- **Retiring does nothing to access.** Members and owners stay until the removal forms run for each of them.
- **Two staged changes on the same entity race.** A second form run on the same user or service before the first apply workflow finishes overwrites the staging value. Wait for the field to clear.
- **Check where `_user.team` comes from.** If your SSO or an integration also writes `team` on users, it may replace the list the pattern appended to. Test this in the demo organization before relying on it.
- **The parent can be a swarm.** The `parent_team` input of **Create swarm** lists every `_team`, with no filter for long-lived teams. A swarm under another swarm is allowed, and the adapter does not check that the parent is long-lived.
- **Two users can share a `github_login`.** The adapter treats the login as the key and keeps one entry.
