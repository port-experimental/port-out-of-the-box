# Identity: guide

Sets up the identity pattern in a Port organization: people and teams from GitHub are linked to Port's `_user` and `_team`. Read the [README](README.md) first for what the pattern is and what it does not do. The files are in [`port-config/`](port-config).

## 1. Implement with AI

Copy this prompt into a coding agent. Connect the Port MCP server to the agent if it should inspect your organization.

> Set up the identity pattern in my Port organization. Read `patterns/identity/README.md`, `patterns/identity/GUIDE.md` and the files in `patterns/identity/port-config/`. Ask me for the inputs in section 3 instead of guessing. Work in a sandbox organization first. Run `port-cli/apply.sh --dry-run` and show me the output before any apply. Ask me before you change anything, including the GitHub mapping. Never print or store a secret: tell me to export `PORT_CLIENT_ID` and `PORT_CLIENT_SECRET` as environment variables. At the end, run the checks in section 5 and report each result.

## 2. Prerequisites

**Port**
- An account with the Admin role, or a role that can edit blueprints and integration mappings.
- Client credentials for the Port API.
- The built-in `_user` and `_team` blueprints. They exist in every organization.

**Customer systems**
- A GitHub organization, and Port's GitHub integration installed for it.
- The GitHub integration has synced at least once, so the `githubUser` and `githubTeam` blueprints exist.
- Port team identifiers that match GitHub team slugs. If they don't, decide the convention before step 4.

**Existing setup**
- `_user` has a `git_hub_user` relation and a `git_hub_username` mirror property. They are part of Port's default data model for a new organization. Keep them. The integration's pull request mapping uses `git_hub_username`, and this pattern fills `git_hub_user`.
- If someone added another relation from `_user` to `githubUser` in an earlier setup, remove that one, so that each user has a single GitHub link. Do not remove `git_hub_user`.

**Tools**
- The [Port CLI](https://docs.port.io/) and `jq` on your path.

## 3. Inputs

| Input | Default | Notes |
|---|---|---|
| `PORT_API_URL` | `https://api.port.io/v1` | Use `https://api.us.port.io/v1` for a US organization |
| `PORT_CLIENT_ID`, `PORT_CLIENT_SECRET` | none | Set as environment variables. Never in files or in the prompt |
| Team identifier convention | GitHub team slug | Confirm it before step 4 |

## 4. Steps

1. **Check the GitHub integration.** In Port, open the Data model page. Expected: `githubUser` and `githubTeam` blueprints exist. If they don't, install the GitHub integration and wait for its first sync, then continue.

2. **Dry run.** From the repository root:

   ```bash
   cd patterns/identity/port-config/port-cli
   ./apply.sh --dry-run
   ```

   Expected: `_user already has 'git_hub_user'` and `would merge into _team: githubTeam`. Nothing changes. If the script says `_user` has no `git_hub_user` relation, stop and check the integration version.

3. **Apply the blueprint additions.**

   ```bash
   ./apply.sh
   ```

   Expected: `updated _team`. `_user` is not changed.

4. **Add the GitHub mapping.** In Port, go to **Connectors**, open your GitHub integration, and open its mapping. Add the two resources in [`port-config/definitions/integrations/github-mapping.yaml`](port-config/definitions/integrations/github-mapping.yaml). Keep the `githubUser` and `githubTeam` resources that are already there. The user resource sets `git_hub_user`, so its value must be the same expression as your `githubUser` identifier. Click **Save & Resync**. Expected: the resync finishes with no errors.

## 5. Verify

Each check has an expected result.

- **Data model.** `_team` has a `githubTeam` relation to `githubTeam`. `_user` has one relation to `githubUser`, which is `git_hub_user`.
- **Users.** Find a Port user whose email matches a GitHub user's email. Expected: the `git_hub_user` relation is set, and `git_hub_username` shows that GitHub user's login. If you have no such user, create one in a sandbox with a matching email. A Port user whose GitHub account has no public email stays unlinked. See the README's section on systems with no email.
- **Pull requests.** A pull request by a linked user has its `creator` relation set to that Port user. The integration's pull request mapping does this through `git_hub_username`.
- **Teams.** Each GitHub team has a Port team whose identifier is its slug, and whose `githubTeam` relation points to it. Expected: the number of Port teams with a `githubTeam` relation equals the number of GitHub teams.
- **No duplicates.** No two Port teams refer to the same GitHub team. Teams that were already in Port keep their identifiers.
- **Repeatable.** Run `./apply.sh` again. Expected: no errors, and the blueprints are unchanged.

## 6. Clean up

`apply.sh` only adds. Clean up is manual.

1. Delete the two resources you added in step 4 from the GitHub mapping, then click **Save & Resync**.
2. In the Data model, remove the `githubTeam` relation from `_team`. Leave `git_hub_user` and `git_hub_username` on `_user`. They are part of Port's default data model, and the pull request mapping uses them. Removing the user resource in step 1 stops new links, but links that are already set stay until you clear them.
3. Port teams that the mapping created stay in Port. Delete one only after you check that it is not a team you need.

## Rules for the agent

- Do not change an existing GitHub mapping resource. Only add the two new ones.
- Do not apply to a production organization without asking.
- Do not delete Port teams, users or blueprints without asking.
