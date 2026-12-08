# Dynamic ownership

Let teams form, change, and dissolve without anyone editing team membership or ownership files by hand.

Ownership in most organizations is static. A service has an owning team, a file such as `CODEOWNERS` names the group that can review it, and both go stale the moment people move. This pattern makes **Port the single place where ownership changes**. A temporary team (a *swarm*) is linked to a service in Port. Access in downstream systems then follows automatically, and every change leaves an audit record.

![How ownership changes dynamically](docs/how-ownership-changes.png)

The pattern is generic. It works with whatever system a customer uses to manage teams and users. The included example syncs membership to GitHub teams, so `CODEOWNERS` never changes. A customer who manages teams in ServiceNow or Okta needs a different adapter for the same design.

## How it works

1. **Create a swarm** in Port with a form: name, period (for example `2026Q4`) and parent team.
2. **Turn on the audit trail.** Every change to a team list is recorded as an `ownership_change` entity, shown on an Ownership trail dashboard. It must be on before step 3, because that is the first change it records.
3. **Add users** to one or more swarms with a form. The user's existing teams are kept.
4. **Link swarms to a service** with a form. The swarms and each swarm's parent team are appended to the service's owners. Existing owners stay. The "service" is whichever blueprint holds the things being owned. It needs Direct ownership (see [Requirements](#requirements)).
5. **The adapter** reads the service's owning teams from Port and makes the matching group in the downstream system contain exactly those people. The example adapter does this for a GitHub team.
6. **Changes can be undone** with forms. **Remove user from swarm** takes one or more swarms out of a user's teams. **Remove swarm from service** takes one or more swarms out of a service's owners, and their parent teams stay. **Retire swarm** marks a swarm retired and sets its end date.

Port's `UPSERT_ENTITY` replaces an entity's `team` list rather than appending to it, so each form workflow reads the current entity from Port's API first, computes the updated list in JQ, and writes it back in the same run. [docs/design.md](docs/design.md) explains this in detail.

## The steps in detail

### 1. Create a swarm

A swarm is the temporary team that everything else hangs on. Creating one changes nothing for anyone yet.

**What you do.** Run the **Create swarm** form in Port. By default only the Admin role can run it, and the setup script can add more teams. It asks for:

- **Swarm name**, for example `Checkout`.
- **Period**, for example `2026Q4`. It is free text, and it is part of the swarm's identifier.
- **Parent team**, one of your long-lived teams.
- **Description**, optional.

**What Port creates.** One team in `_team`:

- The identifier is built from the name and period, for example `swarm-checkout-2026q4`.
- The title is `Checkout swarm 2026Q4`.
- `team_kind` is `swarm`, `status` is `planned`, and `parent_team` points at the team you chose.

A swarm is an ordinary Port team with a few extra fields. It can own services and appear in dashboards like any other team. `team_kind` is the only thing that marks it as a swarm, and it is how the later forms list only swarms.

**Rules.**

- A swarm has exactly one parent. The parent will co-own every service the swarm owns, so the domain team never loses sight of them. This is set here and never changes.
- Running the form again with the same name and period updates that swarm instead of creating a second one. It resets `status` to `planned` and the parent to the one you chose.
- The swarm has no members and no services. Nothing in a downstream system changes until later steps.
- **A user can be in many swarms.** Each swarm is a separate team, and joining one adds it to the user's teams without removing the others. Members are added in step 3.
- **Members don't have to be on the parent.** The parent is the domain team the swarm belongs to, and it co-owns the swarm's services. Joining the swarm doesn't put anyone on the parent, and a member of the parent isn't automatically in the swarm.

### 2. Turn on the audit trail

Step 1 made an empty swarm. The audit trail has to be in place before anyone's teams change, because it only records changes that happen after it exists. Step 1 writes no team list, and step 3 is the first change that does.

**What you do.** Nothing in a form. The audit is part of the pattern, so it is created when you apply the pattern. That adds the `ownership_change` blueprint and two workflows, **Log service owner change** and **Log user team change**, in the **Dynamic Ownership Trail** category. Check that the two workflows are listed in Port before you go on.

**What Port does.** Each workflow runs when an entity's `team` list changes. It writes one `ownership_change` entity, and the entity's identifier is the workflow run's identifier, so one change makes one row. A service change is logged with `entity_type` `service` and `change_type` `owning_team`. A user change is logged with `entity_type` `user` and `change_type` `membership`. Each row keeps the `before` and `after` lists, the entity, who made the change, and when.

**What you should see.** Nothing yet. The first row appears after step 3, when a user's teams change.

**Rules.**

- Only changes to a `team` list are logged. A change to any other field writes no row.
- The audit records every change to a `team` list, including changes that aren't made by the forms. Those haven't been tested yet.
- The audit is only as complete as the time it has been on. Changes made before it existed have no rows.
- Deleting the `ownership_change` blueprint deletes every audit row.

### 3. Add users to a swarm

Step 1 made an empty swarm, and step 2 turned on the audit trail. This step adds people to the swarm.

**Before you start.** Each person needs a `_user` entity in Port. Its identifier is an email address, and it should have a `github_login` if the person should be synced to GitHub. Someone who has never logged in can still be a Staged `_user`. The [identity reference](../../reference-architecture/identity/README.md) covers the email identifier and how to set `github_login` reliably. A person who isn't in Port yet is added the same way: create a Staged `_user` with their email and `github_login`. A Staged user gets no invite email and has no API access until they sign in through SSO, and creating one doesn't use a seat until they log in. Each one is still an entity, and whether entities count toward your plan's limit is not yet confirmed.

**What you do.** Run **Add user to swarm** in Port. It asks for:

- **User**, the `_user` entity to add.
- **Swarms**, one or more non-retired swarms (`team_kind = swarm` and `status != retired`). Long-lived domain teams and retired swarms are excluded from the picker.

**What Port does.** Inside a single workflow run:

1. An HTTP node calls `GET {{ .port.apiUrl }}/v1/blueprints/_user/entities/<user>` (auto-authenticated by Port) to read the user's current `team` list.
2. An `UPSERT_ENTITY` node merges the selected swarms into that `team` list (`(current_teams + swarms) | unique`) while keeping every other team the user is in.

**What you should see.** The user's teams include all of the selected swarms. The audit trail gains one row for the change, with `entity_type` `user` and `change_type` `membership`. The user's GitHub access doesn't change yet — the swarm's members reach GitHub only after the swarm owns a service (step 4) and the sync runs.

**Rules.**

- A user can be added to one or many swarms in a single form submission, and across multiple submissions. Each run keeps the user's existing teams.
- A swarm can have many members. A member doesn't need to be on the parent team.
- Adding a user changes no service. Only step 4 does that.

### 4. Link swarms to a service

Steps 1 and 3 made a swarm and gave it members. This step makes the swarm an owner of a service. It is the step that changes who owns something.

**Before you start.** The pattern needs a **service blueprint**: the Port blueprint that holds the things being owned. This README calls them services, but the blueprint can be whatever you want swarms to own, for example services, repositories or workloads. It must have **Direct ownership**, which gives each entity the `team` list this form writes to. Inherited ownership does not work. The service entities must already exist in the catalog, because the form picks from them and does not create them. The form is bound to one blueprint when you apply the pattern (`SERVICE_BLUEPRINT`, default `service`). The setup script adds Direct ownership if the blueprint has none.

**What you do.** Run **Add swarm to service** in Port. It asks for:

- **Service**, an entity of your service blueprint.
- **Swarms**, one or more non-retired swarms (`team_kind = swarm` and `status != retired`). Long-lived domain teams and retired swarms are excluded from the picker.

**What Port does.** Inside a single workflow run:

1. An HTTP node calls `GET {{ .port.apiUrl }}/v1/blueprints/<service blueprint>/entities/<service>` to read the service's current `team` list.
2. A second HTTP node calls `POST {{ .port.apiUrl }}/v1/blueprints/_team/entities/search` to read the selected swarms and their `parent_team` in one request.
3. An `UPSERT_ENTITY` node writes the service's `team` list as the current owners, plus the swarms, plus each swarm's parent team, with duplicates and empty values removed.

**What you should see.** The service's owners include each selected swarm and each swarm's parent team. Every existing owner is still there. For example, a service owned by `payments` that gets the Checkout swarm (parent `platform`) ends up owned by `payments`, `platform` and `swarm-checkout-2026q4`. The audit trail gains one row for the change, with `entity_type` `service` and `change_type` `owning_team`. Nothing in a downstream system changes yet. The adapter reads the service's owners and the members of each owning team when it runs, so the swarm's members reach GitHub only after the sync (see [step 6 of the getting started guide](gettingstarted.md#6-run-the-github-sync)).

**Rules.**

- **The parent always comes with the swarm.** Linking a swarm adds its parent to the service's owners in the same write. You don't choose the parent here.
- **Owners are only added to.** Existing owners are kept, and linking a swarm that is already an owner changes nothing. The swarm and parent are never added twice.
- **One service per submission.** You can select several swarms for that one service. To link swarms to more services, run the form once per service.
- **A swarm can own many services.** Run the form for each one.
- **Order doesn't matter.** You can link a swarm before or after you add its members. A swarm with no members adds nobody downstream, and the adapter refuses to run if the owners resolve to no people.
- **Removing is a separate form.** **Remove swarm from service** takes a swarm out of the owners, and the parent stays.

### 5. Sync to the downstream system

Steps 1 to 4 change owners in Port. This step makes the downstream system match them. In the example, the downstream system is GitHub, and the downstream group is the team `owners-<repo>`. The sync itself is in [`adapters/github-sync`](adapters/github-sync). This section is about what starts it.

**What you do.** Once, apply the two External Sync workflows with `./apply.sh --with-github-sync` (set `GITHUB_ORG` first). They are in the category **Dynamic Ownership - External Sync**. After that, nothing else is needed. Each change in steps 3, 4 and 6 starts the sync.

**What Port does.** Two workflows, both in apply mode:

- **Sync service owners to GitHub** runs when a service's `team` list changes. It starts the GitHub workflow `sync-owners.yml` for that one service.
- **Sync user teams to GitHub** runs when a user's `team` list changes. It starts `sync-owners.yml` with the teams that were added or removed. The sync then finds every service those teams own and updates each one.

Both wait for the GitHub run and show its result in Port. The Port run links to the GitHub run.

**What you should see.** The Port run ends as "Workflow succeeded". In GitHub, each `owners-<repo>` team matches the owners in Port. Adds and removals both work, so a removal in step 6 takes the person out of GitHub.

**Rules.**

- **Only a change to a `team` list starts the sync.** Deleting a user or a service does not.
- **Runs for one repository can race.** GitHub runs one sync at a time per repository and keeps only the newest waiting run. Two user changes close together are not queued against each other. The sync reads Port's current state each time, so run it again if a team looks wrong.
- **A service with no `owners-<repo>` team is skipped** when a user change started the sync, and reported as a failure when a service change started it.
- **The first apply can remove people.** The sync runs in apply mode. Read the dry run first, as the [GitHub setup](adapters/github-sync/sample-github-setup.md) describes.
- **Port's GitHub integration App needs Actions: Read and write.** Without it, the Port run fails with `Resource not accessible by integration`, and GitHub does not change. See [Permissions you need](gettingstarted.md#permissions-you-need).

### 6. Undo changes

Each add form has a reverse. Use these to take people or services out of their teams. They never delete an entity. Run them in this order when you are removing a swarm: first take it out of the users, then out of the services, then retire it.

**What you do.**

- **Remove user from swarm** (`s4_remove_user_from_swarm`). Pick one user and one or more swarms. Those swarms are taken out of the user's `team` list. Every other team stays.
- **Remove swarm from service** (`s5_remove_swarm_from_service`). Pick one service and one or more swarms. Those swarms are taken out of the service's owners. The swarm's parent team stays, and so does every other owner.
- **Retire swarm** (`s6_retire_swarm`). Pick a swarm. Its `status` becomes `retired` and its `end_date` becomes today. Members and owners are not touched.

**What Port does.**

- The two removal forms read the current entity and write back the list without the selected swarms, the same way the add forms work.
- **Remove swarm from service** checks first. If no owner would remain, it refuses the change and writes a summary to the run. The owners stay as they are.
- **Retire swarm** changes no `team` list. It does not appear in the audit trail, and it does not start the sync.

**What you should see.**

- After a removal from a user, the user's teams no longer include the swarms, and the audit trail gains one row with `entity_type` `user` and `change_type` `membership`.
- After a removal from a service, the owners no longer include the swarm, and the audit trail gains one row with `entity_type` `service` and `change_type` `owning_team`.
- In GitHub, once step 5 is set up, the removed people are taken off the affected `owners-<repo>` teams.
- After a retirement, the swarm no longer appears in the pickers for forms 2 and 3.

**Rules.**

- **Removal does not delete a swarm or an entity.** The swarm stays in Port. Only the team lists change.
- **A user can be removed from one swarm and keep the others.** Removing a swarm the user isn't in changes nothing.
- **A service can't be left with no owner.** If the swarm is the only owner left, the removal is refused. Add another owner first, then remove this one.
- **Retiring a swarm does not remove it from users or services.** Do the two removals first. Otherwise the members stay in GitHub.

## Requirements

- A Port organization, client credentials, and admin rights to change blueprints.
- A **service blueprint** with **Direct ownership**, which gives it the `team` field. This is the blueprint that holds the things swarms will own. The pattern is written against a blueprint called `service`, but any identifier works, and so does any kind of owned thing (services, repositories, workloads). Set `SERVICE_BLUEPRINT` when you apply, and the forms and the audit workflow are bound to that one blueprint. Inherited ownership does not work, because the workflows write the `team` list directly. The entities must already exist, because the forms select them and do not create them.
- Port **users and teams** in the catalog. Each person who joins a swarm needs a `_user` entity, because the forms and the swarm workflows write to `_user` team membership. The `_user` identifier must be an email address, and Port rejects any other value. Users normally arrive through SSO, or are invited. A `_user` created through the API gets Staged status, with no invite email and no API access. An invite gives Invited status and sends an email. Either works for the pattern. The example adapter reads `github_login` on the `_user` entity, and it doesn't need the `githubUser` entity that the GitHub integration creates. See the [user membership reference](https://docs.port.io/platform-administration/users-and-teams/user-membership-reference/).
- For the example adapter: a GitHub organization, a GitHub App with Members read and write permission (separate from Port's GitHub integration), and one team per repository named `owners-<repo>`. The adapter never creates teams. For Port to start the sync when owners change, the Port organization needs its GitHub integration installed, with actions processing on, and that integration's own GitHub App needs the **Actions: Read and write** permission on the sync repository. No token is needed. The [getting started guide](gettingstarted.md#permissions-you-need) lists every permission.
- The [Port CLI](https://docs.port.io/) and `jq`, to apply the Port definitions. The CLI can create everything the pattern needs.

The [getting started guide](gettingstarted.md) walks through these in a sandbox, using the GitHub adapter.

## Constraints

These rules are built into the design. Keep them when you change the pattern.

- **A swarm has exactly one parent domain team.** The parent co-owns every service the swarm owns, so a domain team never loses visibility of a service its swarm owns. The adapter fails if a swarm owns a service without its parent as an owner.
- **Changes append or remove swarms without overwriting other teams.** Existing owners and existing teams are kept. Taking a swarm off a service never removes its parent team, and a removal that would leave a service with no owners is refused.
- **The adapter changes membership only.** It never creates or deletes downstream groups, and it never edits `CODEOWNERS`. It refuses to run if Port resolves no members, so it cannot empty a group by accident.

## Shortcomings

- **Retiring a swarm does not clean up after it.** **Retire swarm** marks a swarm retired and sets its end date. It does not take the swarm out of users' teams or services' owners, because a Port workflow cannot loop over entities. Run **Remove user from swarm** and **Remove swarm from service** for each user and service. Until then, the swarm's members keep their access, and the adapter keeps syncing them.
- **One user or service per form submission.** You can select multiple swarms for one user or one service in a single run, because JQ merges arrays in one write. Adding or removing multiple users or services in a single submission is not supported without a fan-out loop.
- **The GitHub sync starts only when a `team` list changes.** Two optional Port workflows start it, one for a service change and one for a user change. Deleting a user or a service does not start it, and there is no schedule.
- **No approval step.** Anyone who can run the forms can change ownership. Port workflows support approval nodes, so one can be added in front of `s3_add_swarm_to_service`.
- **The example adapter reads all users and teams in one call each.** Very large catalogs need pagination added to the script.
- **Dashboards are optional.** `apply.sh --with-pages` creates them. In a sandbox organization, all four exist and their widgets read back as designed. We have not looked at them with real data.
- **Tested in a sandbox organization:**
  - All six forms have run live, with one swarm, one user and one service at a time. The removal forms and the last-owner guard were run after the adds.
  - The audit workflows have fired. The user and service changes we checked each wrote an `ownership_change` row.
  - The GitHub sync has run in both directions, for service and user changes, in dry-run and apply mode. Its refusal for a swarm owner without its parent team has been seen live.
  - The Port CLI script has been run for real without flags and with `--with-pages`. `--with-github-sync` has only been dry-run through the script.
- **Not yet tested:**
  - Retired swarms dropping out of the form pickers. The filter says so, but we have not checked it in the UI.
  - Deleting a user or a service. Nothing is synced in that case.
  - Two changes close together, and the race described above.
  - Large catalogs.
- **The pattern adds `user` to the allowed `entity_type` values of `ownership_change`.** Some organizations allow only `service` and `team` by default. Without `user`, the audit rows for user changes fail to write.

## Where to go next

- [`gettingstarted.md`](gettingstarted.md): a sandbox walkthrough that uses the GitHub adapter, including a prompt for a coding agent.
- [`docs/design.md`](docs/design.md): the workflows, dashboards, and why they are built this way.
- [`docs/data-model.md`](docs/data-model.md): a table of every property and relation the pattern adds, then each field in detail: who writes and reads it, and the rules the data must keep.
- [`port-config/`](port-config): the Port definitions as JSON in [`definitions/`](port-config/definitions), applied with the [Port CLI](port-config/apply.sh).
- [`adapters/github-sync/`](adapters/github-sync): the example adapter for GitHub.
