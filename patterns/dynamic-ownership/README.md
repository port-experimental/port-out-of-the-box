# Dynamic ownership

Let teams form, change, and dissolve without anyone editing team membership or ownership files by hand.

Ownership in most organizations is static. A service has an owning team, a file such as `CODEOWNERS` names the group that can review it, and both go stale the moment people move. This pattern makes **Port the single place where ownership changes**. A temporary team (a *swarm*) is linked to a service in Port. Access in downstream systems then follows automatically, and every change leaves an audit record.

![How ownership changes dynamically](docs/how-ownership-changes.png)

The pattern is generic. It works with whatever system a customer uses to manage teams and users. The included example syncs membership to GitHub teams, so `CODEOWNERS` never changes. A customer who manages teams in ServiceNow or Okta needs a different adapter for the same design.

## How it works

1. **Create a swarm** in Port with a form: name, period (for example `2026Q4`) and parent team.
2. **Add users** to one or more swarms with a form. The user's existing teams are kept.
3. **Link swarms to a service** with a form. The swarms and each swarm's parent team are appended to the service's owners. Existing owners stay.
4. **The adapter** reads the service's owning teams from Port and makes the matching group in the downstream system contain exactly those people. The example adapter does this for a GitHub team.
5. **Every change is recorded** as an `ownership_change` entity, shown on an Ownership trail dashboard.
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
- **A user can be in many swarms.** Each swarm is a separate team, and joining one adds it to the user's teams without removing the others. Members are added in step 2.
- **Members don't have to be on the parent.** The parent is the domain team the swarm belongs to, and it co-owns the swarm's services. Joining the swarm doesn't put anyone on the parent, and a member of the parent isn't automatically in the swarm.

### 2. Add users to a swarm

Step 1 made an empty swarm. This step adds people to it.

**Before you start.** Each person needs a `_user` entity in Port. Its identifier is an email address, and it should have a `github_login` if the person should be synced to GitHub. Someone who has never logged in can still be a Staged `_user`. The [identity reference](../../reference-architecture/identity/README.md) covers the email identifier and how to set `github_login` reliably. A person who isn't in Port yet is added the same way: create a Staged `_user` with their email and `github_login`. A Staged user gets no invite email and has no API access until they sign in through SSO, and creating one doesn't use a seat until they log in. Each one is still an entity, and whether entities count toward your plan's limit is not yet confirmed.

**What you do.** Run **Add user to swarm** in Port. It asks for:

- **User**, the `_user` entity to add.
- **Swarms**, one or more non-retired swarms (`team_kind = swarm` and `status != retired`). Long-lived domain teams and retired swarms are excluded from the picker.

**What Port does.** Inside a single workflow run:

1. An HTTP node calls `GET {{ .port.apiUrl }}/v1/blueprints/_user/entities/<user>` (auto-authenticated by Port) to read the user's current `team` list.
2. An `UPSERT_ENTITY` node merges the selected swarms into that `team` list (`(current_teams + swarms) | unique`) while keeping every other team the user is in.

**What you should see.** The user's teams include all of the selected swarms. The audit trail gains one row for the change, with `entity_type` `user` and `change_type` `membership`. The user's GitHub access doesn't change yet — the swarm's members reach GitHub only after the swarm owns a service (step 3) and the sync runs.

**Rules.**

- A user can be added to one or many swarms in a single form submission, and across multiple submissions. Each run keeps the user's existing teams.
- A swarm can have many members. A member doesn't need to be on the parent team.
- Adding a user changes no service. Only step 3 does that.

## Requirements

- A Port organization, client credentials, and admin rights to change blueprints.
- A **service blueprint** with **Direct ownership**, which gives it the `team` field. The pattern is written against a blueprint called `service`, but any name works. Inherited ownership does not work, because the workflows write the `team` list directly.
- Port **users and teams** in the catalog. Each person who joins a swarm needs a `_user` entity, because the forms and the swarm workflows write to `_user` team membership. The `_user` identifier must be an email address, and Port rejects any other value. Users normally arrive through SSO, or are invited. A `_user` created through the API gets Staged status, with no invite email and no API access. An invite gives Invited status and sends an email. Either works for the pattern. The example adapter reads `github_login` on the `_user` entity, and it doesn't need the `githubUser` entity that the GitHub integration creates. See the [user membership reference](https://docs.port.io/platform-administration/users-and-teams/user-membership-reference/).
- For the example adapter: a GitHub organization, a GitHub App with Members read and write permission (separate from Port's GitHub integration), and one team per repository named `owners-<repo>`. The adapter never creates teams. For Port to start the sync when owners change, the Port organization needs its GitHub integration installed, with actions processing on. No token is needed.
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
- **The adapter is not scheduled.** It runs on demand. Triggering it from Port when owners change, or on a schedule, is not included.
- **No approval step.** Anyone who can run the forms can change ownership. Port workflows support approval nodes, so one can be added in front of `add_swarm_to_service`.
- **The example adapter reads all users and teams in one call each.** Very large catalogs need pagination added to the script.
- **Dashboards are optional.** They are created through the API, so test them in a sandbox organization first.
- **Not yet verified end to end:**
  - The Port CLI script and the read-modify-write form workflows (`add_user_to_swarm`, `remove_user_from_swarm`, `add_swarm_to_service`, `remove_swarm_from_service`, `retire_swarm`) have not been run in a live organization yet.
  - The audit workflows have not been seen firing in a live organization.
  - The example adapter has not been re-run against GitHub since its script was parameterized.
  - The pattern adds `user` to the allowed `entity_type` values of `ownership_change`. The test organization only allowed `service` and `team`.

## Where to go next

- [`gettingstarted.md`](gettingstarted.md): a sandbox walkthrough that uses the GitHub adapter, including a prompt for a coding agent.
- [`docs/design.md`](docs/design.md): the workflows, dashboards, and why they are built this way.
- [`docs/data-model.md`](docs/data-model.md): a table of every property and relation the pattern adds, then each field in detail: who writes and reads it, and the rules the data must keep.
- [`port-config/`](port-config): the Port definitions as JSON in [`definitions/`](port-config/definitions), applied with the [Port CLI](port-config/apply.sh).
- [`adapters/github-sync/`](adapters/github-sync): the example adapter for GitHub.
