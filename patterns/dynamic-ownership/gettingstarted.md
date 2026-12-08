# Dynamic ownership: getting started

This walks through the pattern in a sandbox, using the GitHub adapter. You create a GitHub organization with three repositories, then a Port organization, then two swarms across the three matching services. One swarm owns two of the services. The sync makes each GitHub owners team match the people who own that service in Port.

A real catalog has its own blueprints, its own teams, and may grant access through a different system. This walkthrough uses GitHub. Read the [README](README.md) for what the pattern is and where it stops. The adapter contract, for a different system, is in [adapters/github-sync/README.md](adapters/github-sync/README.md#the-adapter-contract).

## 1. Set up GitHub

Follow [sample-github-setup.md](adapters/github-sync/sample-github-setup.md) sections 1 and 2.

You create an empty GitHub organization and log in with the GitHub CLI. The rest of those two sections creates three target repositories, `payments-api`, `payments-ledger` and `payments-notifications`, plus `ownership-sync` for the workflow. Each target repository gets an `owners-<repo>` team and a `CODEOWNERS` file. It then invites the test users in `TEST_LOGINS`. After they accept, it adds only `alice-port-demo-user` to the three owners teams. `bob-port-demo-user` and `carol-port-demo-user` stay off those teams until a swarm and the sync add them.

The GitHub App and the sync run come later, in step 6, after Port has the same people.

## 2. Make a Port sandbox

Create a Port organization you can throw away. When Port asks, connect the GitHub organization from step 1. Create a client ID and client secret with permission to change blueprints.

Use the API URL for your org's region. The Credentials page in Port's settings shows it. The script's default is `https://api.port.io/v1`. US organizations use `https://api.us.port.io/v1`. If you use the wrong region, Port rejects valid credentials with `invalid_credentials`.

Export the three values in the shell you use for step 3:

```bash
export PORT_CLIENT_ID=...
export PORT_CLIENT_SECRET=...
export PORT_API_URL=https://api.us.port.io/v1
```

If your shell does not keep these exports between sessions, write them to a file outside the repository, and load it before step 3:

```bash
cat > ~/.port-dynamic-ownership.env <<'EOF'
export PORT_CLIENT_ID=...
export PORT_CLIENT_SECRET=...
export PORT_API_URL=https://api.us.port.io/v1
EOF
chmod 600 ~/.port-dynamic-ownership.env
set -a; source ~/.port-dynamic-ownership.env; set +a
```

Do not paste the secret into a chat, and do not commit the file.

Port's GitHub integration keeps repositories and teams on its own blueprints. This walkthrough reads `github_login` on `_user`, which you set in step 4.

## 3. Apply the pattern

From the repository root, with the [Port CLI](https://docs.port.io/) and `jq` installed:

```bash
cd patterns/dynamic-ownership/port-config
export SERVICE_BLUEPRINT=service
export CREATE_SERVICE_BLUEPRINT=true

./apply.sh --dry-run --with-pages
./apply.sh --with-pages
```

The dry run changes nothing. It prints what each step would do. Read it before you apply. The script adds the pattern's fields to `_team` and `_user`, ensures Direct ownership on the `service` blueprint (or creates it, if it is missing and `CREATE_SERVICE_BLUEPRINT=true`), creates the `ownership_change` blueprint, creates the eight workflows, and creates or updates the four dashboards. The fields are listed in [`docs/data-model.md`](docs/data-model.md#everything-the-pattern-adds).

This is an example of the dry run's output, from a sandbox where `service` already exists. Your lines can differ:

```text
Port API: https://api.us.port.io/v1
Service blueprint: service
Dry run: nothing will be changed

1. Blueprints
  would update blueprint _team: add end_date, period, start_date, status, team_kind, parent_team, parent_team_name, size
  would update blueprint _user: add github_login
  would create blueprint ownership_change
  would update blueprint service: ensure Direct ownership

2. Workflows
  would create workflow s1_create_swarm
  would create workflow s2_add_user_to_swarm
  ...                                      (eight workflow lines in total)

3. Pages
  would create page org_structure          (or "update", if the page exists)
  would create page my_team
  would create page management
  would create page ownership_trail

Done.
```

If the dry run fails with `invalid_credentials`, check the API URL for your region in step 2 first. Then copy the client secret again.

Drop `--with-pages` if you want the workflows without the dashboards. Applying the JSON yourself is under [Apply without the Port CLI](#apply-without-the-port-cli). The command above is the one this walkthrough uses.

## 4. Add teams, people and services

In Port, create:

- Two teams, `platform` and `payments`. Leave them as long-lived teams.
- One `_user` for each login in `TEST_LOGINS`. Its identifier is an email address, not the GitHub login (see the note below). Set `github_login` to that GitHub username, and set its title to the person's first name. Put `alice-port-demo-user` on `payments`. That is why she stays on every owners team: `payments` owns all three services. Leave `bob-port-demo-user` and `carol-port-demo-user` off every team. Step 5 puts them on swarms, and the sync is what adds them to GitHub.
- Three services, each owned by `payments`: `payments_api`, `payments_ledger` and `payments_notifications`. These match the three GitHub repositories. The repository name uses a hyphen where the Port identifier uses an underscore.

> **Your org may already have three default entities.** Port adds the Engineering Intelligence data model to organizations on accounts created on or after May 1, 2026. That gives you `default-org` (an organization) and `default-group` and `default-team` (teams). The docs spell them with hyphens. In our test org, the API lists the teams with underscores (`default_group`, `default_team`). This walkthrough doesn't use them, so leave them in place. The guide says you can rename them or add more, and it doesn't cover deleting them. See [Set up the Engineering Intelligence data model](https://docs.port.io/guides/all/setup-engineering-intelligence-data-model/).

> **`_user` identifiers are email addresses.** Port rejects any other identifier with a 422 error (`"email" must be a valid email`). The pattern works on `_user` entities, so each person who joins a swarm needs one. Use an address you control. In this walkthrough, the three test users use plus-addresses on one inbox, such as `you+alice@getport.io`, the same pattern the [GitHub setup](adapters/github-sync/sample-github-setup.md) uses for their GitHub accounts.
>
> A `_user` you create through the API gets **Staged** status. It has no invite email and no API access, and it becomes Active after its first SSO login. Setting `status: INVITED` on the entity, or using the invite API, sends an invite and gives **Invited** status. Both work for the pattern. The membership reference doesn't cover seats, so check your plan's seat rules before you add real people. The [user membership reference](https://docs.port.io/platform-administration/users-and-teams/user-membership-reference/) lists the statuses.
>
> The `githubUser` entities that the GitHub integration creates are a different blueprint. You can link a `_user` to its `githubUser` through the `git_hub_user` relation, which copies the GitHub login across. The sync doesn't need that link, because it reads `github_login` on the `_user`.

## 5. Run the forms

In Port, run these and watch the entities. The forms are in the category "Dynamic Ownership", numbered in the order you use them (`1. Create swarm`, `2. Add user to swarm`, and so on). The audit workflows are in "Dynamic Ownership Trail". Two swarms share the three services: Checkout owns the API and the ledger, and Alerts owns notifications.

1. **Create swarm.** Name `Checkout`, period `2026Q4`, parent `platform`.
2. **Add user to swarm.** Add `bob-port-demo-user` to Checkout. His teams gain the swarm. Alice stays on `payments` and is not added to the swarm.
3. **Add swarm to service.** Add Checkout to `payments_api`, then again to `payments_ledger`. Each service's owners gain Checkout and `platform`. `payments` is still there.
4. **Create swarm** again. Name `Alerts`, period `2026Q4`, parent `platform`.
5. **Add user to swarm.** Add `carol-port-demo-user` to Alerts.
6. **Add swarm to service.** Add Alerts to `payments_notifications`.

Then try the reverse on one of them. **Remove user from swarm**, **Remove swarm from service**, and **Retire swarm**. The full list, including the case that refuses to leave a service with no owner, is under [Checks](#checks).

## 6. Run the GitHub sync

Follow [sample-github-setup.md](adapters/github-sync/sample-github-setup.md#3-create-the-github-app-and-run-the-sync).

You create a second GitHub App, `ownership-sync-membership`, with Members set to read and write, install it, and keep the private key. It changes team membership. Port starts the sync through its own GitHub integration. That needs no token, but the integration's GitHub App needs **Actions: Read and write**, which is a different permission on a different App. Check it, as [Permissions you need](#permissions-you-need) says. Check that the integration is installed in Port. The rest of that section sets the secrets on `ownership-sync` and runs the sync once per service. The dry run for `payments_api` lists who would change on `owners-payments-api`, and the ledger and notifications runs do the same for their teams. Apply only after you have read each list.

After the three applies, `owners-payments-api` and `owners-payments-ledger` contain Alice and Bob. `owners-payments-notifications` contains Alice and Carol. Alice is on all three because she is on `payments`. Bob and Carol are only on the teams for the services their swarm owns.

Then let Port run the sync for you. Set `GITHUB_ORG` and run `./apply.sh --with-github-sync` from `port-config`. This adds two workflows in the category **Dynamic Ownership - External Sync**: one for a change to a service's owners, one for a change to a user's teams. Both cover additions and removals. From then on, removing Bob from Checkout in Port takes him off the API and ledger teams in GitHub, and Alice stays. The Port run shows "Workflow succeeded" with a link to the GitHub run. Section 3.7 has the details and the limits.

## Ask an agent

Send this to a coding agent, with the Port MCP server connected so it can read the sandbox.

```
You are walking through the dynamic ownership pattern in a sandbox, using the GitHub adapter, so I can see it work. This is a try-out. Do not treat it as a plan for a production catalog.

Start by reading these files in this folder: README.md, gettingstarted.md, docs/design.md, docs/data-model.md, and adapters/github-sync/sample-github-setup.md.

Then follow the numbered steps in gettingstarted.md, in order, starting at the step I name. Rules:

- In step 1, "Create the GitHub organization" in sample-github-setup.md is mine. In step 2, creating the Port organization is mine. In step 6, creating the membership GitHub App (`ownership-sync-membership`) is mine. Check that I have done it, and ask me if I have not.
- Ask me for every value in "Inputs" that I have not given you. Do not guess a value. GitHub values are in adapters/github-sync/sample-github-setup.md.
- Never ask me to paste a secret into the chat. Tell me to export it as an environment variable (PORT_CLIENT_ID, PORT_CLIENT_SECRET) or to add it as a GitHub secret. Never print or store a secret value.
- Use the sandbox Port organization I name. If the organization looks like one that is in use, stop and ask me.
- Apply the Port definitions with the Port CLI script only (port-config/apply.sh).
- Run ./apply.sh --dry-run --with-pages first, show me the output, and wait for my go-ahead before you apply.
- If a command or API call fails, or its output is not what the guide expects, stop and report the exact error. Do not retry a write, and do not work around the failure.
- Create only the sample entities in step 4: the two teams, the three users, and the three services. Run a self-service form only after I approve that form and the entity it targets. Before the "Last-owner guard" check, ask me to set up its test data.
- GitHub: follow adapters/github-sync/sample-github-setup.md. Before each `gh` command that creates, changes or deletes something, show me the exact command and wait for my approval. Invite only the logins I name in `TEST_LOGINS`. Never read the GitHub App private key. Do not run the sync in apply mode unless I say so.
- Permissions: Port's GitHub integration App needs **Actions: Read and write**, and accepting that change is mine, as an organization owner. Check it with the `gh api orgs/$GH_ORG/installations` command in section 3.7 of sample-github-setup.md. If it says `read`, tell me what to change. Do not try to change it yourself.
- Refer to files by their relative path from this folder.
- At the end, run the checks in "Checks" and report each result as pass, fail, or not run, with the reason for any that did not run.
```

## What you need

- The GitHub organization, repositories and test users from step 1. Git and the GitHub CLI.
- A sandbox Port organization, and a client ID and client secret. Step 2 creates these.
- The Port CLI and `jq` for step 3.

## Permissions you need

Check these before you start. Most walkthrough failures come from one of them. The last two are the easy ones to miss.

| Who | Permission | Why | Where |
|---|---|---|---|
| You, in GitHub | Owner of the test organization, and `gh` logged in with the scopes `admin:org`, `repo` and `workflow` | Creates the repositories, teams, invitations and the sync workflow | [Sample setup, section 1](adapters/github-sync/sample-github-setup.md#1-create-the-github-organization-you) |
| The Port client you export in step 2 | Permission to change blueprints, workflows and pages. An admin client is simplest | `apply.sh` writes all three | Step 2 |
| The Port client stored as GitHub secrets on `ownership-sync` | At least read access to the `_user`, `_team` and service entities. The walkthrough reuses the client from step 2 | The sync reads who owns what | [Sample setup, 3.4](adapters/github-sync/sample-github-setup.md#3-create-the-github-app-and-run-the-sync) |
| The `ownership-sync-membership` GitHub App | Organization permission **Members: Read and write**, and nothing else. Installed on the organization | Adds and removes people on the `owners-<repo>` teams | [Sample setup, 3.1](adapters/github-sync/sample-github-setup.md#3-create-the-github-app-and-run-the-sync) |
| **Port's GitHub integration App**, a different App whose name differs per organization (`port-identity-sync` in the sandbox this was tested in) | Repository permission **Actions: Read and write**, on `ownership-sync` or on all repositories. An organization owner must accept the permission update | Lets Port start the sync workflow. With only **Read**, the Port workflow fails with `Resource not accessible by integration`, and nothing changes in GitHub | [Sample setup, 3.7](adapters/github-sync/sample-github-setup.md#3-create-the-github-app-and-run-the-sync) |
| People who run the forms in Port | The Admin role, or a team listed in `REQUESTOR_TEAMS` | The forms run only for them | Step 3 |

Port's GitHub integration App does not change team membership. Only the membership App does. Check the integration App's permission with the `gh api orgs/$GH_ORG/installations` command in 3.7, and read `permissions.actions`. It must say `write`.

## Inputs

GitHub inputs, including `GH_ORG`, `TARGET_REPOS`, `SYNC_REPO`, `TEST_LOGINS` and `PERMANENT_LOGIN`, are in [sample-github-setup.md](adapters/github-sync/sample-github-setup.md#inputs). `TEST_LOGINS` is a space-separated list of GitHub usernames, for example `TEST_LOGINS="alice-port-demo-user bob-port-demo-user carol-port-demo-user"`. `PERMANENT_LOGIN` is the one of those who stays on every owners team, for example `alice-port-demo-user`.

| Input | Default | Set it with | Used in |
|---|---|---|---|
| Service blueprint identifier | `service` | `SERVICE_BLUEPRINT` | Step 3 |
| Create a service blueprint? | `true` for this walkthrough | `CREATE_SERVICE_BLUEPRINT` | Step 3 |
| Roles and teams that can run the forms | `Admin`, and no teams | `REQUESTOR_TEAMS`, comma separated | Step 3 |
| Port API URL | `https://api.port.io/v1` | `PORT_API_URL`, with `/v1`. Use `https://api.us.port.io/v1` for a US organization. See step 2 | Step 3 |
| Port client ID and secret | none | `PORT_CLIENT_ID`, `PORT_CLIENT_SECRET` | Steps 3 and 6 |
| Port's GitHub integration ID | `github-ocean` in the sandbox | `GITHUB_INTEGRATION_ID`, from Port's Connectors page. No token needed, but its GitHub App needs **Actions: Read and write**. See 3.7 in sample-github-setup.md | Step 6 |
| GitHub organization for the sync workflows | none | `GITHUB_ORG`, required with `--with-github-sync` | Step 6 |
| Sync repository | `ownership-sync` | `SYNC_REPO` | Step 6 |

## Apply without the Port CLI

The walkthrough uses the Port CLI. To apply the pattern another way, apply the files in [`port-config/definitions`](port-config/definitions) through the Port API: blueprints first, then workflows, then pages. The blueprint files for `_team`, `_user` and the service blueprint are additions to merge into the existing blueprint. [`apply.sh`](port-config/apply.sh) shows the merge. This way has not been tried.

## Checks

Run these in the sandbox. You run each form in Port, or you approve the agent to run it.

| Check | How | Expected |
|---|---|---|
| Create a swarm | **Create swarm**, name `Checkout`, period `2026Q4`, parent `platform` | A `_team` entity with `team_kind = swarm` and `parent_team` set |
| Add a user | **Add user to swarm** for `bob-port-demo-user` and Checkout | Bob's teams gain Checkout. Alice stays on `payments` |
| Link to a service | **Add swarm to service** for `payments_api`, then again for `payments_ledger` | Both services gain Checkout and `platform`. The other owners stay |
| Second swarm | Create `Alerts` with parent `platform`, add `carol-port-demo-user`, and add it to `payments_notifications` | Notifications gains Alerts and `platform`. Checkout's services are unchanged |
| Remove a user | **Remove user from swarm** for `bob-port-demo-user` and Checkout | Checkout is gone from that user. The other teams stay |
| Remove from a service | **Remove swarm from service** for `payments_ledger` and Checkout | Checkout is gone from the ledger. `platform` and the other owners stay. The API still has Checkout |
| Last-owner guard | Set a service's owners to a single swarm by hand, then run **Remove swarm from service** | The owners stay as they are, and the workflow run summary explains that removing the last owner was refused. Setting the owners by hand also starts the GitHub sync, which refuses with a parent-team message and leaves GitHub unchanged. Restore the owners afterwards |
| Retire a swarm | **Retire swarm** for Alerts | `status` is `retired` and `end_date` is today. Members and owners stay as they are, and no ownership row is written |
| Audit | Open **Ownership trail** | A row for each service change and each membership change |
| Dashboards | Open **Org Structure**, **My Team**, **Management** and **Ownership trail** | Org Structure lists teams and people. My Team shows the services and teammates of your teams. Management lists services with no owner and people in no team. Ownership trail lists the rows from the audit check above |
| GitHub dry run | [Sample setup, step 3.5](adapters/github-sync/sample-github-setup.md#3-create-the-github-app-and-run-the-sync), once per service | Each diff matches that service's Port owners |
| GitHub apply | [Sample setup, step 3.6](adapters/github-sync/sample-github-setup.md#3-create-the-github-app-and-run-the-sync), once per service | Each `owners-<repo>` team matches its service |
| Automatic sync, service | After `./apply.sh --with-github-sync`, run **Add swarm to service** or **Remove swarm from service** for one service. See [3.7](adapters/github-sync/sample-github-setup.md#3-create-the-github-app-and-run-the-sync) | The `Sync service owners to GitHub` run ends as successful, with a link to a `sync-owners.yml` run. That service's `owners-<repo>` team matches Port |
| Automatic sync, user | Run **Add user to swarm** or **Remove user from swarm** for one user | The `Sync user teams to GitHub` run ends as successful. The user is added to or removed from the `owners-<repo>` team of every service that swarm owns |

If an owner or a team disappears after a form runs, stop. Leave the GitHub sync in dry-run. Compare the entity with its row on Ownership trail, and report it.

## Remove the sandbox

1. **GitHub.** Follow [sample-github-setup.md](adapters/github-sync/sample-github-setup.md#clean-up).
2. **Port CLI.** The CLI folder has no remove command. Delete the eight workflows, the two External Sync workflows if you applied them, the four pages, and the `ownership_change` blueprint in Port. Deleting `ownership_change` deletes its audit rows.
3. **Sample data.** The swarms, the sample users, and the three services stay in the catalog. Delete them in Port when you are done with the sandbox.
