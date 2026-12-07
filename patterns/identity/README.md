# Identity

Port needs to know who the people and teams are, and how they map to the tools where they actually work. This pattern links those identities. Port's user and team are the canonical accounts, and each one is linked to its record in every tool, so that anything built on top can follow the link.

## The problem

Each tool keeps its own copy of people and teams, such as GitHub, Jira, PagerDuty and Okta. The same person has a different ID in each tool, and the same team can appear in two tools under different names. Without links, Port sees many unrelated records. Anything that depends on "who is this person" or "which team is this" breaks.

## How it works

The pattern uses Port's built-in blueprints as the canonical accounts: `_user` for people and `_team` for teams. Each tool's integration creates its own user and team blueprints, such as GitHub User and GitHub Team. The pattern relates each tool user to a Port user, and each tool team or group to a Port team. A tool user is also related to the tool team it belongs to, and that relation is how membership is read.

![Identity overview: tool users and teams relate to Port's User and Team](docs/data-model.png)

Three rules hold the design together:

- **People are matched by email.** The `_user` identifier is the email address. A tool user whose email matches an existing Port user is linked to that account. If no Port user matches, Port creates a disabled account that an administrator must activate. When a tool has no email for its users, see [When a source system has no email address](#when-a-source-system-has-no-email-address).
- **The relation exists, the mapping fills it.** Port's default data model for a new organization already has a relation from `_user` to the GitHub user blueprint (`git_hub_user`), but nothing sets it. The pattern adds a resource to the integration's mapping that targets `_user` and sets that relation. It does not add a second relation.
- **Teams are matched by slug or name.** The `_team` identifier is the tool's team slug or group name, such as a GitHub team slug or an Okta group name. If the identifiers don't match, the mapping creates duplicate teams.
- **Membership is read, never written.** Who is on a tool team is read through the tool's own relation, from a tool user to its team. Port does not write it. Fields that Port owns, such as a team's lifecycle, parent or owned services, are not written by identity.

The diagram shows four tools. Only GitHub is covered by this pattern so far. PagerDuty, Jira and Okta follow the same shape, but they are not verified, which is why they are drawn with dashed borders.

## Requirements

- A Port organization with the `_user` and `_team` blueprints, and an admin role that can edit blueprints and integration mappings.
- The integration for each tool you link, installed and syncing. GitHub is the one covered here.
- A relation from `_user` to each tool's user blueprint. For GitHub it is `git_hub_user`, which is in Port's default data model. A relation from `_team` to each tool's team blueprint, which [`port-config/`](port-config) adds for GitHub.
- An email address for each tool user, or the approach in [When a source system has no email address](#when-a-source-system-has-no-email-address).
- An agreed team identifier convention, so that each Port team matches one tool team.

## When a source system has no email address

Matching on email assumes that the tool gives Port an email for every user. Some tools don't. GitHub is the common example: a user's public email is often empty, so an email match links nobody. This section uses GitHub to show what to do instead. A tool that has a verified email for every user does not need it.

![When a source system has no email: linking a Port user to GitHub by login](docs/no-email-github.png)

| Relation | From, to | Set by |
|---|---|---|
| `git_hub_user` | `_user` to `githubUser` (single) | In Port's default data model. A Port workflow sets it, from the user's `github_login` |
| `githubTeam` | `_team` to `githubTeam` (single) | The GitHub integration's team mapping |
| `team` | `githubUser` to `githubTeam` (many) | The GitHub integration |

- **A Port user exists first.** Port creates users by invite or SSO, and the identifier is the email address. This path links an existing user to GitHub. It does not create users.
- **People are linked by login, not email.** Each Port user has a `github_login`, and a workflow sets the `git_hub_user` relation from it.
- **Teams and membership work as in the overview.** The Port team identifier is the GitHub team slug, and membership is read through `githubUser.team`.

### Linking people reliably

A link between a Port user and a GitHub account is only as reliable as the source of `github_login`. Other patterns use these links to decide who gets access, so a wrong link is an access error. For a production setup:

1. **Use an authoritative source.** Take the login from a system that already ties the GitHub account to the person, such as GitHub Enterprise Managed Users or an identity provider attribute. Avoid free typing.
2. **Keep it one-to-one.** Before setting the relation, check that no other Port user has the same login, and that the GitHub user is not linked to someone else.
3. **Prove control for self-entered logins.** If a person enters their own login, they should prove they own it, for example by signing in with GitHub on a self-service page. That page is outside Port.
4. **Review a bulk load.** List the proposed pairs with the identity provider's name next to the GitHub name, and have a person approve them.
5. **Detect drift.** A scheduled check should flag a Port user whose login is not a current member of the GitHub organization, and a GitHub user with no Port user.

## Contract for other patterns

Other patterns can rely on identity for the following. They should not depend on anything else it does.

- A Port user's identifier is their email. Their account in each tool is in that tool's user relation, for example `git_hub_user`. A user with no link for a tool has no identity there, and other patterns must not act for them in that tool.
- A Port team's identifier is the tool team's slug or name, and it links to that team.
- Membership is read through relations: from a tool user to its tool team, and from `_team` to the tool team.
- Identity never writes to a team or user that another pattern owns, such as a temporary team, a team's lifecycle fields, or a service's owner.

The `dynamic-ownership` pattern builds on this contract. It is not on `main` yet.

## Shortcomings

- **The no-email path is a design only.** The workflow that sets `git_hub_user` from `github_login`, and the checks in [Linking people reliably](#linking-people-reliably), are not built yet.
- **The `_user` relation is the integration's, and it can differ by version.** The pattern uses `git_hub_user`, which is the name in a live organization and the one the integration's pull request mapping uses. Port's mapping guide calls it `githubUser`. `apply.sh` checks the name. The relations for Jira, Okta and other tools come from the docs only and are not verified.
- **Membership is not on `_user.team`.** Membership is read through relations, so Port views and permissions that use `_user.team` won't show tool team membership. I haven't verified whether a tool's mapping can populate `_user.team`.
- **Only GitHub is in scope, and none of this has run in a live organization.** Jira, PagerDuty and Okta are in the overview but are not covered or verified.
- **In the no-email path, users must exist first.** A person with no Port user cannot be linked.
- **Team identifiers need a convention per customer.** A mismatch creates duplicate teams.
- **Derived teams must be excluded.** A team that another pattern creates in a tool must be excluded from the team mapping, or it comes back as a real Port team.
- **Team types and groups are left out for now.**
- **Outbound sync is out of scope.** Writing membership back to a tool belongs to the patterns that build on this one.

## Documentation

- Setup guide: [`GUIDE.md`](GUIDE.md).
- Overview diagram: [`docs/data-model.png`](docs/data-model.png). Its editable source is [`docs/data-model.drawio`](docs/data-model.drawio).
- No-email diagram, with GitHub as the example: [`docs/no-email-github.png`](docs/no-email-github.png). Its editable source is [`docs/no-email-github.drawio`](docs/no-email-github.drawio).
- Blueprint additions and the GitHub mapping: [`port-config/`](port-config).
- Design notes: none yet.
