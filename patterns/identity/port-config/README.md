# Identity: port-config

What the [identity pattern](../README.md) adds to Port, and how to apply it. The [guide](../GUIDE.md) has the steps.

| Path | What it is |
|---|---|
| [`definitions/blueprints/team.json`](definitions/blueprints/team.json) | Adds the `githubTeam` relation to Port's built-in `_team` blueprint |
| [`definitions/blueprints/user.json`](definitions/blueprints/user.json) | Adds the `githubUser` relation and the `github_login` mirror property to `_user` |
| [`definitions/integrations/github-mapping.yaml`](definitions/integrations/github-mapping.yaml) | The two GitHub integration resources that link users and teams. Added in the Port UI, not by the script |
| [`port-cli/apply.sh`](port-cli/apply.sh) | Applies the two blueprint files with the Port CLI. Merge-only, with `--dry-run` |

## Notes

- **Merge only.** `apply.sh` adds to `_team` and `_user`. It does not remove anything, so removing the pattern is a manual step (see the guide's clean up).
- **The GitHub mapping is not applied by the script.** It is pasted into the GitHub integration's mapping in the Port UI, which keeps the existing `githubUser` and `githubTeam` resources.
- **Requires the GitHub integration to have synced.** The script stops if `githubUser` or `githubTeam` does not exist, because the relations point to them.
- **Port CLI only.** This pattern does not include Terraform, following the [patterns layout](../../README.md).
- **No adapter.** Identity is inbound only, and the Port GitHub integration does the work. There is no code outside Port.
