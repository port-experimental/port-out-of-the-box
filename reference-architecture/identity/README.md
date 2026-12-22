# Identity

Port needs to know who the people and teams are, and how they map to the tools where they actually work. This reference architecture shows how to link them. Port's user and team are the canonical accounts, and each one is linked to its record in every tool, so that anything built on top can follow the link.

This is a reference, not a pattern. It uses Port's foundational pieces (blueprints, relations and integration mappings) and ships no workflow or pipeline. Use it to design your own setup, and copy the [examples](examples).

## The problem

Each tool keeps its own copy of people and teams, such as GitHub, Jira, PagerDuty and Okta. The same person has a different ID in each tool, and the same team can appear in two tools under different names. Without links, Port sees many unrelated records. Anything that depends on "who is this person" or "which team is this" breaks.

## How it works

The design uses Port's built-in blueprints as the canonical accounts: `_user` for people and `_team` for teams. Each tool's integration creates its own user and team blueprints, such as GitHub User and GitHub Team. You relate each tool user to a Port user, and each tool team or group to a Port team. A tool user is also related to the tool team it belongs to, and that relation is how membership is read.

![Identity overview: tool users and teams relate to Port's User and Team](docs/data-model.png)

Five rules hold the design together:

- **People are matched by email.** The `_user` identifier is the email address. A tool user whose email matches an existing `_user` is linked to that account. If no `_user` matches, the mapping creates one, and Port adds it as a Staged user: no invite email, and the person becomes Active on their first SSO login. When a tool has no email for its users, see [When a source system has no email address](#when-a-source-system-has-no-email-address).
- **A `_user` needs an email.** The email is the `_user` identifier, so a person without one can't have a `_user`. A `_user` can exist before its owner logs in. It is Staged when created through the blueprint (no invite email), Invited when created with `status: INVITED` (which sends an invite), and Active after the person's first login. A GitHub user who never logs into Port can still have a Staged `_user`, if you have their email.
- **The relation exists, the mapping fills it.** Port's default data model for a new organization already has a relation from `_user` to the GitHub user blueprint (`git_hub_user`), but nothing sets it. Add a resource to the integration's mapping that targets `_user` and sets that relation. Do not add a second relation.
- **Teams are matched by slug or name.** The `_team` identifier is the tool's team slug or group name, such as a GitHub team slug or an Okta group name. If the identifiers don't match, the mapping creates duplicate teams.
- **Membership is read, never written.** Who is on a tool team is read through the tool's own relation, from a tool user to its team. Port does not write it. Fields that Port owns, such as a team's lifecycle, parent or owned services, are not written by identity.

The diagram shows four tools. Only GitHub is covered here so far. PagerDuty, Jira and Okta follow the same shape, but they are not verified, which is why they are drawn with dashed borders.

### The link from a tool user back to `_user`

Port's default data model has a relation from `_user` to `githubUser` only. A second relation from `githubUser` to `_user` would let you go from a GitHub user, or from a pull request's creator, to the Port person in one hop. It carries no new information, because `git_hub_user` already records the link, and it needs a second write that must agree with the first. If you add it, fill both from the same email expression so they cannot drift. This reference does not adopt it.

## Requirements

- A Port organization with the `_user` and `_team` blueprints, and an admin role that can edit blueprints and integration mappings.
- The integration for each tool you link, installed and syncing. GitHub is the one covered here.
- A relation from `_user` to each tool's user blueprint. For GitHub it is `git_hub_user`, which is in Port's default data model. A relation from `_team` to each tool's team blueprint, for example the one in [`examples/team.json`](examples/team.json).
- An email address for each tool user, or the approach in [When a source system has no email address](#when-a-source-system-has-no-email-address).
- An agreed team identifier convention, so that each Port team matches one tool team.

## Try it for GitHub

Do this in a sandbox organization first.

1. **Check the integration.** In the Data model, confirm that `githubUser` and `githubTeam` exist, and that `_user` has the `git_hub_user` relation and the `git_hub_username` mirror. Keep both. The integration's pull request mapping uses `git_hub_username`. If someone added another relation from `_user` to `githubUser`, remove that one.
2. **Add the team relation.** On `_team`, add a relation named `githubTeam` that targets `githubTeam` and is single, as in [`examples/team.json`](examples/team.json). Only add to `_team`. Do not replace the blueprint.
3. **Add the mapping.** In **Connectors**, open the GitHub integration's mapping and add the two resources in [`examples/github-mapping.yaml`](examples/github-mapping.yaml). Keep the `githubUser` and `githubTeam` resources that are already there. The user resource sets `git_hub_user`, so its value must be the same expression as your `githubUser` identifier. Click **Save & Resync**.
4. **Check.**
   - A Port user whose email matches a GitHub user's email has `git_hub_user` set, and `git_hub_username` shows the login.
   - A pull request by that user has its `creator` relation set to the Port user.
   - Each GitHub team has one Port team whose identifier is its slug, with `githubTeam` pointing to it, and no two Port teams refer to the same GitHub team.

To undo it, delete the two mapping resources and resync, and remove the `githubTeam` relation from `_team`. Links that are already set, and Port teams the mapping created, stay until you delete them.

## When a source system has no email address

Matching on email assumes that the tool gives Port an email for every user. Some tools don't. GitHub is the common example: a user's public email is often empty, so an email match links nobody. This section uses GitHub to show what to do instead. You still need an email for each person, but it can come from another source, such as your identity provider, and it doesn't have to be the GitHub email. A tool that gives a verified email for every user does not need this section.

![When a source system has no email: linking a Port user to GitHub by login](docs/no-email-github.png)

| Relation | From, to | Set by |
|---|---|---|
| `git_hub_user` | `_user` to `githubUser` (single) | In Port's default data model. A step you build sets it, from the user's `github_login` |
| `githubTeam` | `_team` to `githubTeam` (single) | The GitHub integration's team mapping |
| `team` | `githubUser` to `githubTeam` (many) | The GitHub integration |

Taking the person from no email to a link takes three steps, in this order:

1. **Get an email for the person.** The `_user` identifier is an email, so a person needs one before they can be linked. Take it from an authoritative source, such as your identity provider or HR system. If nobody has an email for the person, they can't be linked, and this design can't include them.
2. **Create the `_user` as Staged or Invited.** A Staged `_user` gets no invite email. It suits someone who may never sign in, and they become Active if they later sign in through SSO. An Invited `_user` gets an invite email, and suits someone who should sign in now. Neither uses a seat until the person logs in, but each `_user` is still an entity. Whether entities count toward a plan's limit is not confirmed.
3. **Set `github_login`, and the link follows.** A step you build, such as a workflow, sets `git_hub_user` from the user's `github_login`. This reference does not ship that step. The practices below apply to the login, not the email.
- **Teams and membership work as in the overview.** The Port team identifier is the GitHub team slug, and membership is read through `githubUser.team`.

### Linking people reliably

A link between a Port user and a GitHub account is only as reliable as the source of `github_login`. If other systems use these links to decide who gets access, a wrong link is an access error. For a production setup:

1. **Use an authoritative source.** Take the login from a system that already ties the GitHub account to the person, such as GitHub Enterprise Managed Users or an identity provider attribute. Avoid free typing.
2. **Keep it one-to-one.** Before setting the relation, check that no other Port user has the same login, and that the GitHub user is not linked to someone else.
3. **Prove control for self-entered logins.** If a person enters their own login, they should prove they own it, for example by signing in with GitHub on a self-service page. That page is outside Port.
4. **Review a bulk load.** List the proposed pairs with the identity provider's name next to the GitHub name, and have a person approve them.
5. **Detect drift.** A scheduled check should flag a Port user whose login is not a current member of the GitHub organization, and a GitHub user with no Port user.

## What other patterns can rely on

Patterns that build on this design can rely on the following. They should not depend on anything else it does.

- A Port user's identifier is their email. Their account in each tool is in that tool's user relation, for example `git_hub_user`. A user with no link for a tool has no identity there, and other patterns must not act for them in that tool.
- A Port team's identifier is the tool team's slug or name, and it links to that team.
- Membership is read through relations: from a tool user to its tool team, and from `_team` to the tool team.
- Identity never writes to a team or user that another pattern owns, such as a temporary team, a team's lifecycle fields, or a service's owner.

## Limitations and what is not verified

- **No-email linking is guidance only.** No workflow or drift check ships with this reference.
- **The** `_user` **relation is the integration's, and it can differ by version.** The examples use `git_hub_user`, which is the name in a live organization and the one the integration's pull request mapping uses. Port's mapping guide calls it `githubUser`. The relations for Jira, Okta and other tools come from the docs only and are not verified.
- **Membership is not on** `_user.team`**.** Membership is read through relations, so Port views and permissions that use `_user.team` won't show tool team membership. I haven't verified whether a tool's mapping can populate `_user.team`.
- **Only GitHub is in scope, and the mappings have not been applied in a live organization.** Jira, PagerDuty and Okta are in the overview but are not covered or verified.
- **The** `githubTeam` **relation name on** `_team` **is a working name.** Other tools need their own relation, and the naming is not settled.
- **There is no link from a tool user back to** `_user`**.** See the section above.
- **People with no email cannot be linked.** The `_user` identifier is an email, so a person without one has no `_user` to link.
- **Team identifiers need a convention per customer.** A mismatch creates duplicate teams.
- **Derived teams must be excluded.** A team that another pattern creates in a tool must be excluded from the team mapping, or it comes back as a real Port team.
- **The team mapping does not guard against teams with no slug.**
- **Team types and groups are left out for now.**
- **Outbound sync is out of scope.** Writing membership back to a tool belongs to the patterns that build on this one.

## Files

- Overview diagram: [`docs/data-model.png`](docs/data-model.png). Its editable source is [`docs/data-model.drawio`](docs/data-model.drawio).
- No-email diagram, with GitHub as the example: [`docs/no-email-github.png`](docs/no-email-github.png). Its editable source is [`docs/no-email-github.drawio`](docs/no-email-github.drawio).
- The `_team` relation to add: [`examples/team.json`](examples/team.json).
- The GitHub mapping resources: [`examples/github-mapping.yaml`](examples/github-mapping.yaml).
