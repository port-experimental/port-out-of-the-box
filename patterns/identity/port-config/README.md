# Identity: port-config

What the [identity pattern](../README.md) adds to Port, and how to apply it. The [guide](../GUIDE.md) has the steps.

| Path | What it is |
|---|---|
| [`definitions/blueprints/team.json`](definitions/blueprints/team.json) | Adds the `githubTeam` relation to Port's built-in `_team` blueprint |
| [`definitions/integrations/github-mapping.yaml`](definitions/integrations/github-mapping.yaml) | The two GitHub integration resources that link users and teams. The user resource fills the relation that the integration already added to `_user`. Added in the Port UI, not by the script |
| [`port-cli/apply.sh`](port-cli/apply.sh) | Checks that the GitHub integration's blueprints and the `_user` relation exist, and adds the team relation. Merge-only, with `--dry-run` |

## Notes

- **`_user` is not changed.** Port's default data model already has the `git_hub_user` relation and the `git_hub_username` mirror property on `_user`. The integration's pull request mapping depends on them, so do not remove or duplicate them. The user mapping resource is what fills the relation.
- **Merge only.** `apply.sh` adds to `_team`. It does not remove anything, so removing the pattern is a manual step (see the guide's clean up).
- **The GitHub mapping is not applied by the script.** It is pasted into the GitHub integration's mapping in the Port UI, which keeps the existing `githubUser` and `githubTeam` resources.
- **Requires the GitHub integration to have synced.** The script stops if `githubUser` or `githubTeam` does not exist, or if `_user` has no `git_hub_user` relation.
- **Port CLI only.** This pattern does not include Terraform, following the [patterns layout](../../README.md).
- **No adapter.** Identity is inbound only, and the Port GitHub integration does the work. There is no code outside Port.
