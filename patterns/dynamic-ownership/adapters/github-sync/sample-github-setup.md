# GitHub sample setup

How to create a GitHub organization that can try the [dynamic ownership pattern](../../README.md) with this adapter. The Port half is the [getting started guide](../../gettingstarted.md).

Do sections 1 and 2 before the Port guide. Do section 3 after the guide has extended the blueprints and seeded the test users, because the sync reads those users.

Use a test organization, not one your team depends on.

**A free GitHub plan is enough.** The organization, the private repositories, the owners teams and the GitHub App in this file all work on the free plan.

**GitHub limits dummy users.** Past a certain number of dummy accounts, GitHub starts blocking further ones from joining. This file does not name that number. The walkthrough invites three. Keep the list small, and expect GitHub to refuse new ones at some point.

**Each dummy user needs its own email address.** GitHub will not create a second account on an address that already has one. A Port address can stand in for several accounts by adding a label after the name: `you+alice@getport.io` and `you+bob@getport.io` both arrive in the `you@getport.io` inbox. Someone without a Port address needs a separate inbox for each dummy account.

## Inputs

| Input | Example | Set it with |
|---|---|---|
| GitHub organization | `port-pattern-dynamic-ownership` | `GH_ORG` |
| Target repositories | `payments-api payments-ledger payments-notifications` | `TARGET_REPOS`, space separated |
| Sync repository | `ownership-sync` | `SYNC_REPO` |
| Test users | `alice-port-demo-user bob-port-demo-user carol-port-demo-user` | `TEST_LOGINS` |
| Permanent member | `alice-port-demo-user` | `PERMANENT_LOGIN`, one of `TEST_LOGINS` |
| Membership App client ID (`ownership-sync-membership`) | none | Repository variable `OWNERSHIP_APP_CLIENT_ID` |
| Membership App installation ID | none | Repository variable `OWNERSHIP_INSTALLATION_ID` |
| Membership App private key | none | Repository secret `OWNERSHIP_APP_PRIVATE_KEY` |
| Port's GitHub integration ID | `github-ocean` in the sandbox | Port's Connectors page. Used by the Port workflow. Its GitHub App needs **Actions: Read and write**. See 3.7 |

`TEST_LOGINS` is a space-separated list of GitHub usernames. Each value is a username, such as `alice-port-demo-user`, not an email address and not a person's name. Leave it empty to skip the invitations.

`PERMANENT_LOGIN` is the one test user who belongs to the long-lived team that owns every service. Section 2 adds only that user to the three owners teams. The other logins stay out of those teams until a swarm and the sync put them there.

The commands below also use `PORT_CLIENT_ID`, `PORT_CLIENT_SECRET` and `PORT_API_URL` from the [guide](../../gettingstarted.md#inputs).

## 1. Create the GitHub organization (you)

Create a new, empty GitHub organization. Do not add repositories or teams to it yourself. Section 2 does that.

1. In GitHub, create an organization. The free plan is enough for the test. Note its name. This is `GH_ORG`.
2. Log in with the GitHub CLI, and give it the scopes the agent needs:

   ```bash
   gh auth login
   gh auth refresh -h github.com -s admin:org,repo,workflow
   gh auth status
   ```

**Expected:** the organization exists, you are its owner, and it has no repositories and no teams. `gh auth status` lists the `admin:org`, `repo` and `workflow` scopes.

## 2. Create the GitHub test data (agent)

Give the agent `GH_ORG`, `TARGET_REPOS` (the three repositories below, unless you say otherwise), `SYNC_REPO` (`ownership-sync`), `TEST_LOGINS`, and `PERMANENT_LOGIN`.

The three target repositories are the ones from the Earnest try-out: `payments-api`, `payments-ledger` and `payments-notifications`. Each gets its own `owners-<repo>` team. The walkthrough then puts two swarms across the three matching Port services, so you can see a swarm own more than one service and two swarms sit side by side.

The agent runs the steps below in order. It shows you each command and waits for your approval before running it. If a repository or team already exists, the command fails, and the agent stops and reports it. It does not delete anything.

Run the command blocks with bash. In zsh, `$TARGET_REPOS` does not split on spaces, and the loop creates one repository whose name is both names joined together. `bash` then paste, or start each block with `bash -c '...'`.

**2.1 Check the organization is empty.** The agent lists the repositories and teams. If there are any, it stops.

**2.2 Create the repositories and the owners teams.** Run this from the root of the `port-out-of-the-box` repository. It creates one owners team and one `CODEOWNERS` file per target repository.

```bash
export GH_ORG=<your-empty-test-org>
export TARGET_REPOS="payments-api payments-ledger payments-notifications"
export SYNC_REPO=ownership-sync
# GitHub usernames, space separated. Not email addresses.
export TEST_LOGINS="alice-port-demo-user bob-port-demo-user carol-port-demo-user"
export PERMANENT_LOGIN=alice-port-demo-user

gh repo create $GH_ORG/$SYNC_REPO --private --add-readme

for repo in $TARGET_REPOS; do
  gh repo create $GH_ORG/$repo --private --add-readme
  gh api -X POST orgs/$GH_ORG/teams -f name=owners-$repo -f privacy=closed
  gh api -X PUT orgs/$GH_ORG/teams/owners-$repo/repos/$GH_ORG/$repo -f permission=push
  CODEOWNERS=$(printf '# Owners are maintained by Port. Do not edit by hand.\n* @%s/owners-%s\n' "$GH_ORG" "$repo" | base64)
  gh api -X PUT repos/$GH_ORG/$repo/contents/.github/CODEOWNERS \
    -f message="Add CODEOWNERS for owners-$repo" -f content="$CODEOWNERS"
done
```

**2.3 Copy the sync workflow and script into the sync repository.** This puts the adapter on the default branch, where GitHub can list and run it. Run it from the repository root.

```bash
SRC=$PWD/patterns/dynamic-ownership/adapters/github-sync
TMP=$(mktemp -d)
gh repo clone $GH_ORG/$SYNC_REPO $TMP/$SYNC_REPO
cp -R $SRC/.github $SRC/scripts $TMP/$SYNC_REPO/
cd $TMP/$SYNC_REPO
git add -A
git commit -m "Add the owners sync workflow and script"
git push origin HEAD
cd -
```

**2.4 Invite the test users (agent, after your approval).** Invite only the logins in `TEST_LOGINS`. With the example above, the loop invites `alice-port-demo-user`, `bob-port-demo-user` and `carol-port-demo-user`. `TEST_LOGINS="alice-port-demo-user bob-port-demo-user"` invites two. The loop sends each one an invitation to join the organization. It does not add them to the team yet.

Check the list before you run the loop:

```bash
echo "Inviting: $TEST_LOGINS"
```

```bash
for login in $TEST_LOGINS; do gh api -X PUT orgs/$GH_ORG/memberships/$login -f role=member; done
```

**2.5 Accept the invitations (each test user).** Each test user does this on their own account:

1. Open the invitation email from GitHub, sent to the address on their GitHub account. The subject is "… invited you to join `<GH_ORG>`".
2. Click **Join `<GH_ORG>`**.
3. Confirm that the organization now shows under their GitHub profile, at `https://github.com/<GH_ORG>`.

If the email did not arrive, the agent can send the invitation again by running the command in 2.4 again.

**2.6 Add the permanent member to the owners teams.** Only a user who has accepted can be added. Add `PERMANENT_LOGIN` to all three teams, and leave the other test users off them. The sync adds those users later, and only to the teams for services their swarm owns. Choose one method.

*Method A: GitHub web UI (the org owner does this):*

1. Open `https://github.com/orgs/<GH_ORG>/teams/owners-payments-api`.
2. Click **Members**, then **Add a member**.
3. Type `alice-port-demo-user` (or whichever login is `PERMANENT_LOGIN`), select it, and click **Add**.
4. Do the same for `owners-payments-ledger` and `owners-payments-notifications`.

*Method B: the agent runs this command, after your approval:*

```bash
for repo in $TARGET_REPOS; do
  gh api -X PUT orgs/$GH_ORG/teams/owners-$repo/memberships/$PERMANENT_LOGIN -f role=member
done
```

**2.7 Remove the account that created the teams.** GitHub adds the creator to a new team. The first sync apply removes anyone who is not an owner in Port, so the agent removes your own account from each owners team, unless you tell it to keep you as a test user. Your account needs a `github_login` in Port for that.

```bash
CREATOR=$(gh api user --jq .login)
for repo in $TARGET_REPOS; do
  gh api -X DELETE orgs/$GH_ORG/teams/owners-$repo/memberships/$CREATOR
done
```

**2.8 Check the result.** Run these from any terminal logged in with `gh`:

```bash
# Every test user is an organization member
gh api orgs/$GH_ORG/members --jq '.[].login'

for repo in $TARGET_REPOS; do
  echo "--- owners-$repo"
  gh api orgs/$GH_ORG/teams/owners-$repo/members --jq '.[].login'
  gh api --silent orgs/$GH_ORG/teams/owners-$repo/repos/$GH_ORG/$repo && echo "team has access to $repo"
done
```

**Expected:**
- The GitHub organization has four private repositories: `payments-api`, `payments-ledger`, `payments-notifications` and `$SYNC_REPO`.
- Every login in `TEST_LOGINS` is an organization member. Each `owners-<repo>` team has `PERMANENT_LOGIN` and not the other test users. The creator's account is not on those teams.
- Each owners team has access to its repository.
- Each target repository has a `.github/CODEOWNERS` file that points at its owners team.
- `$SYNC_REPO` has `.github/workflows/sync-owners.yml` and `scripts/sync-owners.mjs` on its default branch.

Continue with the [getting started guide](../../gettingstarted.md#2-make-a-port-sandbox).

## 3. Create the GitHub App and run the sync

Come back here after [step 4 of the getting started guide](../../gettingstarted.md#4-add-teams-people-and-services) has added the sample users. The getting started walkthrough uses this adapter. The [contract](README.md#the-adapter-contract) is what another system would implement.

**3.1 Create the membership App (you).** This App changes team membership when the sync runs. Create it from the organization's settings, not your personal settings. Open `https://github.com/organizations/$GH_ORG/settings/apps/new`, or go to the organization's **Settings > Developer settings > GitHub Apps > New GitHub App**. An App created from your personal settings belongs to your account, and "Install App" then offers only your personal account.

Name it `ownership-sync-membership`, or another name that no App in the organization uses. Port's GitHub integration has its own App, and the two are separate. Under **Organization permissions**, set **Members** to **Read and write**, and leave every other permission at no access. Install it on the organization. Generate a private key. Note the **Client ID** and the **installation ID**, which is the number at the end of the installation URL. This is manual. Creating an App needs the GitHub UI.

This App needs no Actions permission. Port starts the sync through its own GitHub integration, and that App does need one: **Actions: Read and write**. It is covered, with how to check it, in 3.7.

**3.2 Check the teams.** Section 2 created `owners-payments-api`, `owners-payments-ledger` and `owners-payments-notifications`, and pointed each `CODEOWNERS` file at its team. Check that the members are the people you expect, and remove anyone else as in step 2.7. For your own repositories, create one team per repository named `owners-<repo>`, with `CODEOWNERS` pointing at it, for example:

```
* @your-org/owners-payments-api
```

**3.3 Check the sync repository.** Section 2 copied the adapter into `$SYNC_REPO` on its default branch. Check that `.github/workflows/sync-owners.yml` and `scripts/sync-owners.mjs` are there. For your own setup, copy `.github/` and `scripts/` from this folder into the root of a repository you own, and commit them to its default branch. GitHub only lists a `workflow_dispatch` workflow after it is on the default branch.

**3.4 Set the secrets and variables.** In the sync repository, under Settings, add the membership App's values. Port's GitHub integration needs nothing here.

| Kind | Name | Value |
|---|---|---|
| Secret | `PORT_CLIENT_ID` | Port client ID |
| Secret | `PORT_CLIENT_SECRET` | Port client secret |
| Secret | `OWNERSHIP_APP_PRIVATE_KEY` | The App's private key, the full PEM text |
| Variable | `OWNERSHIP_APP_CLIENT_ID` | The App's Client ID |
| Variable | `OWNERSHIP_INSTALLATION_ID` | The installation ID |
| Variable | `OWNERSHIP_GITHUB_ORG` | Your GitHub organization, for example `$GH_ORG` |
| Variable | `PORT_API_URL` | Port API including `/v1`, for example `https://api.port.io/v1` |
| Variable | `SERVICE_BLUEPRINT` | Optional. Defaults to `service` |

The variables can be set from the CLI:

```bash
gh variable set OWNERSHIP_GITHUB_ORG -R $GH_ORG/$SYNC_REPO -b "$GH_ORG"
gh variable set PORT_API_URL -R $GH_ORG/$SYNC_REPO -b "$PORT_API_URL"
gh secret set PORT_CLIENT_ID -R $GH_ORG/$SYNC_REPO -b "$PORT_CLIENT_ID"
gh secret set PORT_CLIENT_SECRET -R $GH_ORG/$SYNC_REPO -b "$PORT_CLIENT_SECRET"
```

Set `OWNERSHIP_APP_PRIVATE_KEY` from a file, for example `gh secret set OWNERSHIP_APP_PRIVATE_KEY -R $GH_ORG/$SYNC_REPO < app-key.pem`, then delete the file. The other App values are set the same way, with `gh variable set`. Never paste the private key into a chat.

**3.5 Run a dry run.** The sync handles one service and one repository per run, or a list of teams (below). Open **Actions > Sync owners team > Run workflow**, or run it with `gh workflow run sync-owners.yml -R $GH_ORG/$SYNC_REPO`, once for each row:

| `service` | `repo` | Team the run updates |
|---|---|---|
| `payments_api` | `payments-api` | `owners-payments-api` |
| `payments_ledger` | `payments-ledger` | `owners-payments-ledger` |
| `payments_notifications` | `payments-notifications` | `owners-payments-notifications` |

Set `mode` to `dry-run` for each.

These runs are manual. Once Port starts the sync on owner changes (3.7), the runs are triggered by Port instead, and these checks stay useful for testing.

To sync every service that some teams own in one run, leave `service` and `repo` empty and set `teams` to a comma separated list of Port team identifiers, for example `swarm-checkout-2026q4`. The repository name is the service identifier with `_` replaced by `-`. Give either `service` and `repo`, or `teams`, not both. This is the form Port uses after a user change.

**Expected:** each job summary lists the members to add, remove, and leave alone. It makes no changes to GitHub. The three diffs can differ, because the services do not have to share owners.

**3.6 Apply.** Only after you have reviewed each dry run, run the same three workflows with `mode = apply`.

**Expected:** the members of each `owners-<repo>` team match the Port users who own that service and have a `github_login`.

> **Warning:** the first apply can remove people. GitHub adds the creator of a team to it. If you created `owners-<repo>` by hand, or with section 2, your own account is in it, and the sync removes it because it is not an owner in Port. Step 2.7 removes it. Check the dry run first.

**3.7 Let Port start the sync (no token).** Port starts the sync whenever the owners of a service or the teams of a user change, so you don't have to run it by hand. Port does this with its GitHub integration, which is already connected to the sandbox organization. You don't create a token or a Port secret for it.

Two Port workflows do the work. They sit in the category **Dynamic Ownership - External Sync**. They belong to this GitHub adapter, not to the core pattern, so a customer on another system replaces these two and keeps everything else. They are in [`port-config/workflows`](port-config/workflows) in this folder.

| Workflow | Starts when | What it starts |
|---|---|---|
| `s9_sync_service_change`, "Sync service owners to GitHub" | A service's owning teams change, by adding or by removing | `sync-owners.yml` for that service, with `repo` set to the service identifier with `_` replaced by `-`, and `mode` set to `apply` |
| `s9_sync_user_change`, "Sync user teams to GitHub" | A user's teams change, by adding or by removing | `sync-owners.yml` with `teams` set to the teams that were added or removed and `mode` set to `apply`. The sync finds every service those teams own and updates each `owners-<repo>` team |

A user change can reach many services, and a Port workflow cannot loop over them. That is why the second workflow passes team names and lets the sync find the services.

Both workflows wait for the GitHub run and mark the Port run succeeded or failed. The GitHub run fails if any membership change fails, so a successful Port run means every change went through. The Port run links to the GitHub run.

**Permissions this needs.** An organization owner does this part.

Port's GitHub integration is a GitHub App that Port created when you connected GitHub in Port. Its name differs between organizations. In the sandbox this was tested in, it was `port-identity-sync`. It does not change team membership, and the sync does not use it for that. It only starts the workflow.

Starting a workflow needs the permission **Actions: Read and write** on that App. The App may only have **Read** when you connect GitHub. Check it:

```bash
gh api orgs/$GH_ORG/installations --jq '.installations[] | {app_slug, repository_selection, permissions}'
```

Find Port's integration App in the list. `permissions.actions` must be `write`, and `repository_selection` must be `all`, or `selected` with `$SYNC_REPO` included. If `actions` is `read`:

1. Open the App's permissions page: `https://github.com/organizations/$GH_ORG/settings/apps/<app_slug>/permissions`. Under **Repository permissions**, set **Actions** to **Read and write**, and save.
2. In the organization, open **Settings > GitHub Apps > Installed GitHub Apps**, open the App, and accept the permission update. Until you accept it, the installation keeps the old permission.
3. Run the `gh api` command again to check that `actions` now says `write`.

If the App's permissions page is not available to you, your organization does not own the App, and its owner has to make the change.

Without this permission, the Port workflow fails at its second step with `Error dispatching workflow: Resource not accessible by integration`. Nothing changes in GitHub.

The Port workflow node that starts the sync is an integration action. It asks the integration to run `sync-owners.yml` in `$SYNC_REPO`. The node sets:

- `integrationProvider`: `github-ocean`
- `integrationInvocationType`: `dispatch_workflow`
- `installationId`: the integration's identifier, `github-ocean` in the sandbox
- `org`: `$GH_ORG`, set explicitly
- `repo`: `$SYNC_REPO`
- `workflow`: `sync-owners.yml`

Check the integration first:

1. In Port, open the **Connectors** page (Data sources), and find the GitHub integration. Note its identifier.
2. Confirm it is installed and that actions processing is on. For an installation hosted by Port, actions processing is on by default.

Port reports the GitHub run's result back through webhook events. Live events are on by default for an installation hosted by Port. A self-hosted installation needs them turned on, or the Port run stays at "Dispatching workflow".

**Apply the two workflows.** The apply script creates them when you add `--with-github-sync`. Run it after 3.5 and 3.6, so you have read the dry runs and applied the first sync by hand. The workflows run in `apply` mode, so the first change they see can remove people from a team. Read the warning under 3.6.

```bash
cd patterns/dynamic-ownership/port-config
export GITHUB_ORG=$GH_ORG
# Optional. Defaults: GITHUB_INTEGRATION_ID=github-ocean, SYNC_REPO=ownership-sync
./apply.sh --dry-run --with-github-sync
./apply.sh --with-github-sync
```

**Test it.** Change who owns something in Port, and check that GitHub follows:

1. Run **Add swarm to service** for one service, or **Add user to swarm** for one user.
2. In Port, open **Workflows**. The matching `s9_sync_*` run shows "Workflow succeeded", with a link to the GitHub run.
3. Open that GitHub run's summary. It lists who was added or removed on each `owners-<repo>` team. Check the team in GitHub.
4. Take the change back, for example by clearing the user's teams, and check that the same two places show the removal.

If Port rejects the request, stop and report the exact error. The most common cause is the Actions permission above.

**Expected:** the Connectors page lists the GitHub integration as installed. Each change in Port starts one GitHub run, the Port run ends as successful, and the `owners-<repo>` teams match Port. No GitHub token or Port secret is needed for the dispatch.

**Limits to know**

- **The first apply can remove people.** The workflows run in `apply` mode. Do 3.5 and 3.6 first.
- **Only a change to the `team` list starts them.** Deleting a service or a user entity, or retiring a swarm, does not. Remove the user from the swarm and the swarm from the service, as the forms do.
- **The repository name comes from the service identifier,** with `_` replaced by `-`. A service with a different repository name needs the workflow changed.
- **A service with no `owners-<repo>` team is skipped** when the sync was started by a user change, and reported as a failure when it was started by a service change.
- **Two changes close together can race.** GitHub runs one sync at a time per repository and keeps only the newest waiting run. Runs started by a user change are not queued against each other. The sync reads Port's current state each time, so if a team looks wrong after a burst of changes, run the sync once more for that service.

## Clean up

1. Remove the workflow and scripts from your repository. Review the members of each `owners-<repo>` team, because the sync does not put back people it removed. Uninstall the GitHub App if nothing else uses it.
2. Delete the test repositories and teams when you no longer need them. This needs the `delete_repo` scope:

   ```bash
   for repo in $TARGET_REPOS; do
     gh api -X DELETE repos/$GH_ORG/$repo
     gh api -X DELETE orgs/$GH_ORG/teams/owners-$repo
   done
   gh api -X DELETE repos/$GH_ORG/$SYNC_REPO
   ```
