# Dynamic ownership: GitHub adapter

A sample adapter for the [dynamic ownership pattern](../../README.md). It keeps the GitHub team `owners-<repo>` in step with service ownership in Port, which is what turns an ownership change in Port into GitHub access.

The adapter is customer-specific. It is one implementation of the adapter contract below, built for customers who manage teams and users in Git. A customer who manages teams in ServiceNow or Okta needs a different implementation of the same contract.

## The adapter contract

Any adapter does the following. The GitHub adapter is one way to do it.

1. **Input:** a service identifier and the name of a downstream group, here `owners-<repo>`.
2. **Read the desired members from Port:** the service's owning teams, then every user in those teams who has the identifier the downstream system uses. Users who own the service but have no identifier are reported, not guessed.
3. **Refuse to run** if the service has no owners, a swarm owns the service without its parent team, or no members resolve.
4. **Change membership only.** Never create or delete the group, and never edit ownership files.
5. **Report the diff** before it changes anything, with a dry-run mode.

## What is in here

| Path | Contents |
|---|---|
| `.github/workflows/sync-owners.yml` | The workflow. It is started by Port, or by hand from the Actions tab. It must sit at the root of the repository that runs it. |
| `scripts/sync-owners.mjs` | The sync. Needs Node 20 and no packages. |
| `port-config/workflows/` | The two Port workflows that start the sync: `s9_sync_service_change` and `s9_sync_user_change`, in the category "Dynamic Ownership - External Sync". Apply them with `./apply.sh --with-github-sync` |

The workflow is a thin wrapper around the script. To run the script from another CI system, set the same environment variables and run `node scripts/sync-owners.mjs`.

The workflow takes either `service` and `repo`, for one service, or `teams`, a comma separated list of Port team identifiers, for every service those teams own. Port uses the first after a service change and the second after a user change. In `teams` mode the repository name is the service identifier with `_` replaced by `-`, and a service with no `owners-<repo>` team is skipped.

Setup steps, including the test organization, the GitHub App and the secrets, are in [sample-github-setup.md](sample-github-setup.md). The Port half is the [getting started guide](../../gettingstarted.md).

## Behaviors to know

- **The first apply can remove people.** GitHub adds the creator of a team to it. If you created `owners-<repo>` by hand, your own account is in it, and the sync removes it because it is not an owner in Port. Check the dry run.
- **One run, one service,** unless you give `teams`. By hand, run it once per service and repository pair.
- **Port starts it** when a service's owning teams or a user's teams change, in `apply` mode, if you applied the two External Sync workflows. Port's GitHub integration App needs **Actions: Read and write** for this. See 3.7 in [sample-github-setup.md](sample-github-setup.md).
- **Only changes to the `team` list start it.** Deleting a user or a service, or a change made while the Port workflows are not applied, does not. There is no cron. To sync on a schedule, add an `on: schedule` trigger that runs with `teams` set to your swarm identifiers.
- **Runs for the same repository queue, but runs started by a user change do not queue against each other,** so two changes close together can race. The sync reads Port's current state each time. Run it again if a team looks wrong.
- **Port users without an identifier are skipped.** The job summary lists them, so you can add the identifier in Port.

## Replacing it

To use another system, keep the contract and replace the GitHub half of the script. Reading the desired members from Port does not depend on GitHub. Only the calls that read and change the downstream group are specific to GitHub.
