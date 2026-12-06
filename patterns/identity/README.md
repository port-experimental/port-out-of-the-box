# Identity

Port needs to know who the people and teams are, and how they map to the tools where they actually work. This pattern links those identities. Port's user and team are the canonical accounts, and each one is linked to its record in a tool, so that anything built on top can follow the link.

## The problem

Each tool keeps its own copy of people and teams, such as GitHub, Jira, PagerDuty and Okta. The same person has a different ID in each tool, and the same team can appear in two tools under different names. Without links, Port sees many unrelated records. Anything that depends on "who is this person" or "which team is this" breaks.

## How it works

The pattern uses Port's built-in blueprints as the canonical accounts: `_user` for people and `_team` for teams. The GitHub integration creates the tool-side entities, `githubUser` and `githubTeam`. The pattern adds the links between them.

![Identity data model: Port User and Team, linked to GitHub User and GitHub Team](docs/data-model.png)

| Relation | From, to | Set by |
|---|---|---|
| `githubUser` | `_user` to `githubUser` (single) | A Port workflow, from the user's `github_login` |
| `githubTeam` | `_team` to `githubTeam` (single) | The GitHub integration's team mapping |
| `team` | `githubUser` to `githubTeam` (many) | The GitHub integration |

Four rules hold the design together:

- **A Port user exists first.** Port creates users by invite or SSO, and the identifier is the email address. The pattern links an existing user to GitHub. It does not create users.
- **People are linked by GitHub login, not email.** Each Port user has a `github_login`, and a workflow sets the `githubUser` relation from it. GitHub's public email is often empty, so it is not used to match.
- **Teams are linked by slug.** The `_team` identifier is the GitHub team slug, and the integration's team mapping sets the relation. If the identifiers don't match, the mapping creates duplicate teams.
- **Membership is read, never written.** Who is on a GitHub team is read through `githubUser.team`. Port does not write it. Fields that Port owns, such as a team's lifecycle, parent or owned services, are not written by identity.

PagerDuty, Jira and Okta follow the same shape: their users relate to `_user`, and their teams or groups relate to `_team`. Only GitHub is in scope here.

## Linking people reliably

A link between a Port user and a GitHub account is only as reliable as the source of `github_login`. Other patterns use these links to decide who gets access, so a wrong link is an access error. For a production setup:

1. **Use an authoritative source.** Take the login from a system that already ties the GitHub account to the person, such as GitHub Enterprise Managed Users or an identity provider attribute. Avoid free typing.
2. **Keep it one-to-one.** Before setting the relation, check that no other Port user has the same login, and that the GitHub user is not linked to someone else.
3. **Prove control for self-entered logins.** If a person enters their own login, they should prove they own it, for example by signing in with GitHub on a self-service page. That page is outside Port.
4. **Review a bulk load.** List the proposed pairs with the identity provider's name next to the GitHub name, and have a person approve them.
5. **Detect drift.** A scheduled check should flag a Port user whose login is not a current member of the GitHub organization, and a GitHub user with no Port user.

## Requirements

- A Port organization with the `_user` and `_team` blueprints, and an admin role that can edit blueprints and integration mappings.
- The GitHub integration, installed and syncing. It creates the `githubUser` and `githubTeam` blueprints.
- Port users that already exist, with the email address as identifier.
- A source for each person's GitHub login. See [Linking people reliably](#linking-people-reliably).
- A `github_login` property and a `githubUser` relation on `_user`, and a `githubTeam` relation on `_team`. [`port-config/`](port-config) adds these.
- An agreed team identifier convention, so that each Port team matches one GitHub team.

## Contract for other patterns

Other patterns can rely on identity for the following. They should not depend on anything else it does.

- A Port user's identifier is their email. Their GitHub account is in `githubUser`. A user with no `githubUser` relation has no GitHub identity link, and other patterns must not act for them on GitHub.
- A Port team's identifier is the GitHub team's slug, and it links to that team.
- Membership is read through relations: `githubUser` to `githubTeam`, and `_team` to `githubTeam`.
- Identity never writes to a team or user that another pattern owns, such as a temporary team, a team's lifecycle fields, or a service's owner.

The `dynamic-ownership` pattern builds on this contract. It is not on `main` yet.

## Shortcomings

- **The linking workflow and the checks are not built.** The workflow that sets `githubUser` from `github_login`, and the checks in [Linking people reliably](#linking-people-reliably), do not exist yet.
- **Membership is not on `_user.team`.** Membership is read through relations, so Port views and permissions that use `_user.team` won't show GitHub team membership. I haven't verified whether the GitHub mapping can populate `_user.team`.
- **Only GitHub is in scope, and this design is untested.** It has not been run in a live organization. The Okta, Jira and PagerDuty mappings are not covered.
- **Users must exist first.** A person with no Port user cannot be linked.
- **Team identifiers need a convention per customer.** A mismatch creates duplicate teams.
- **Derived teams must be excluded.** A team that another pattern creates in GitHub must be excluded from the team mapping, or it comes back as a real Port team.
- **Team types and groups are left out for now.**
- **Outbound sync is out of scope.** Writing membership back to GitHub belongs to the patterns that build on this one.

## Documentation

- Setup guide: [`GUIDE.md`](GUIDE.md).
- Data model diagram: [`docs/data-model.png`](docs/data-model.png). Its editable source is [`docs/data-model.drawio`](docs/data-model.drawio).
- Blueprint additions and the GitHub mapping: [`port-config/`](port-config).
- Design notes: none yet.
