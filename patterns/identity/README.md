# Identity

Port needs to know who the people and teams are, and how they map to the tools where they actually work. This pattern links those identities. Each person and team in a tool becomes one canonical account in Port, and every tool-specific record relates to it.

## The problem

Each tool keeps its own copy of people and teams, such as GitHub, Jira, PagerDuty and Okta. The same person has a different ID in each tool, and the same team can appear in two tools under different names. Without links, Port sees many unrelated records. Anything that depends on "who is this person" or "which team is this" breaks.

## How it works

The pattern uses Port's system blueprints as the canonical accounts: `_user` for people and `_team` for teams. Integrations create the tool-specific entities, and mappings relate each one to its canonical account.

```
PagerDuty user ─┐
Jira user ──────┤
GitHub user ────┼──▶ _user (Port user)
Okta user ──────┘

Jira team ──────┐
GitHub team ────┼──▶ _team (Port team) ──▶ Group
Okta group ─────┘
```

The diagram shows the identity model this pattern follows. The `Group` level is not defined in this pattern yet (see [Shortcomings](#shortcomings)).

Three rules hold the design together:

- **People are matched by email.** The `_user` identifier is the email address. A tool user whose email matches an existing Port user links to that account. If no account matches, Port creates a disabled account that an administrator must activate.
- **Teams are matched by name or slug.** The `_team` identifier is the tool's team slug, such as a GitHub team slug or an Okta group name. If the identifiers don't match, the mapping creates duplicate teams.
- **Identity is inbound only.** Tools are the source of truth for who exists and who is on a tool team. Port reads membership through relations and never writes it. Fields that Port owns, such as a team's lifecycle, parent or owned services, are not written by the identity mappings.

## Requirements

- A Port organization with the `_user` and `_team` blueprints, and an admin role that can edit blueprints and integration mappings.
- The integration for each tool you link. GitHub is the minimum. Each integration must be installed and syncing.
- Port's `githubTeam` relation on the Team blueprint, and the `githubUser` relation and `github_login` mirror on the User blueprint, so that team and user membership can be read through relations. [`port-config/`](port-config) adds these.
- A matching email for each Port user and tool user you want linked.
- An agreed team identifier convention, so that each Port team matches one tool team.

## Contract for other patterns

Other patterns can rely on identity for the following. They should not depend on anything else it does.

- A Port user's identifier is their email. Their GitHub identity is in `githubUser`.
- A Port team's identifier is the tool team's slug or name, and it links to that tool team.
- Membership is read through relations: `githubUser` to `githubTeam`, and `_team` to `githubTeam`.
- Identity never writes to a team or user that another pattern owns, such as a temporary team, a team's lifecycle fields, or a service's owner.

The `dynamic-ownership` pattern builds on this contract. It is not on `main` yet.

## Shortcomings

- **Membership is not on `_user.team`.** Membership is read through relations, so Port views and permissions that use `_user.team` won't show tool-team membership. I haven't verified whether the GitHub mapping can populate `_user.team`.
- **Only GitHub is verified.** The pattern org was tested with GitHub. The Okta, Jira and PagerDuty mappings are not tested.
- **Team identifiers need a convention per customer.** A mismatch creates duplicate teams.
- **Unmatched users need manual activation.** A tool user with no matching email gets a disabled Port account until an administrator activates it.
- **Derived teams must be excluded.** A team that another pattern creates in a tool must be excluded from the inbound team mapping, or it comes back as a real Port team.
- **The Group level is undefined.** The diagram shows `Team` related to `Group`, but this pattern doesn't yet say what a Group is or how it is mapped.
- **Outbound sync is out of scope.** Writing membership back to tools belongs to the patterns that build on this one.

## Documentation

- Setup guide: [`GUIDE.md`](GUIDE.md).
- Blueprint additions and the GitHub mapping: [`port-config/`](port-config).
- Design notes: none yet.
