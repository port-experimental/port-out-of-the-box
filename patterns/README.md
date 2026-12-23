# Patterns

A **pattern** is a complex use case that Port makes simple to manage. It is built from more than one of Port's pillars, and it can be implemented for many customers, with each one adapting it to their own organization.

## What counts as a pattern

A pattern has all of these properties:

- **It combines more than one pillar.** A pattern uses several of Port's building blocks together, for example blueprints, relations, workflows, pages, and integrations, so that the whole works as one capability.
- **It solves a complex problem.** The use case is hard to build from scratch. Port turns it into something a team can install, run, and maintain.
- **It applies to multiple customers.** The same design fits many organizations. Customers change names, teams, and details, but not the shape of the solution.

## What is not a pattern

Some things are needed in almost every Port setup, whatever the use case. These are **foundational concepts**, not patterns:

- **Blueprints**, the data model that everything else depends on.
- **Workflows**, the way Port runs automated and self-service processes.
- **Promotion pipelines**, the way configuration moves between environments, such as Integration, Staging, and Production.

Each of these is a building block. A pattern uses them, but a pattern is not one of them. For example, a workflow that creates a Jira ticket is a foundational workflow. A system that uses blueprints, workflows, pages, and an external integration to keep access in sync with ownership is a pattern.

A quick test: if the concept is needed no matter what the use case is, it is foundational. If it only makes sense as part of a particular complex problem that uses several pillars together, it is a pattern.

## How patterns are organized

Each pattern lives in its own folder under `patterns/`, laid out like this:

```
patterns/<pattern-name>/
├── README.md        what the pattern is, why it exists, its requirements and limits
├── GUIDE.md         a sandbox walkthrough, with a prompt for a coding agent
├── docs/            design and reference material: data model, diagrams, decisions
├── adapters/        customer-specific: parts outside Port that vary by customer
└── port-config/     port-specific: what you create in Port
    ├── definitions/ the Port objects as JSON: blueprints, workflows, pages
    ├── apply.sh     applies the definitions with the Port CLI
    └── README.md    what the folder holds, and how to apply it
```

- **`README.md`** is the what and the why. See [Scope](#scope-of-the-readme-and-the-guide).
- **`GUIDE.md`** is the guide. See [The guide](#the-guide).
- **`docs/`** is reference material: design decisions, the data model, and diagrams. Neither the README nor the guide repeats it.
- **`adapters/`** (customer-specific) holds the artifacts that connect the pattern to systems outside Port. These depend on the customer's ecosystem. Think of it as an interface with sample implementations. For example, the dynamic ownership pattern's `github-sync/` is one implementation for customers who manage teams and users in Git. A customer who manages teams in ServiceNow or Okta needs a different implementation of the same design.
- **`port-config/`** (port-specific) holds what a customer creates in Port: blueprints, workflows, and pages.
  - `definitions/` holds the Port objects as JSON. These files do not depend on any tool.
  - `apply.sh` applies them with the Port CLI, which can create everything a pattern needs. A pattern uses the Port CLI only, and does not include Terraform.

### Scope of the README and the guide

The README and the guide have separate jobs. Keep each one to its own job.

- **`README.md` is the what and the why.** It covers:
  - the concept: the problem the pattern solves and how the design works, at a high level;
  - constraints and requirements: what the design assumes, such as the blueprints, ownership model, or Port features it needs;
  - shortcomings: what the pattern does not do, its known limits, and what has not been verified yet;
  - links to `GUIDE.md`, and to `docs/` for design detail.

  It does not contain install commands, setup steps, or the agent prompt.
- **`GUIDE.md` is the guide.** It walks through the pattern in a sandbox, with one sample adapter and a small set of sample data, so someone can see it work. A customer's own catalog and teams differ. The walkthrough picks one adapter and stays with it. It links back to the README for what the pattern is.

### The guide

Every pattern has a `GUIDE.md`. Someone trying the pattern should be able to follow the steps, or hand the folder to a coding agent. Write it so that a person and an agent can both follow it. The walkthrough picks one sample adapter and uses it from the first step.

A guide has these parts, in this order:

1. **A short introduction.** Say that this is a sandbox walkthrough, and point at the README for the concept and its limits.
2. **Steps.** Numbered, and first. The outside system comes before Port. The shortest path that shows the pattern working, with one way to apply the Port definitions. Each step names what to do and what you should see.
3. **Ask an agent.** A prompt to copy into a coding agent, below the steps. It tells the agent to read the pattern's files, to ask for inputs instead of guessing, to stay in the sandbox, to run a dry run first, and to ask before it changes anything.
4. **What you need, and inputs.** The tools, the credentials, and the values the person provides. An agent asks for the inputs.
5. **Apply without the Port CLI.** Another way to apply the definitions, such as through the Port API, for a team that does not use the Port CLI.
6. **Checks.** Expected results, so a person or an agent can confirm the try-out worked.
7. **Remove the sandbox.** How to delete what the walkthrough created.

To keep a guide safe for an agent to follow:

- Start in a sandbox organization, and run a dry run before any apply. Steps should be safe to repeat.
- Never put secrets in the prompt or in files. Pass credentials as environment variables.
- Say what the agent must not do without asking, such as applying to a production organization or changing an existing blueprint beyond adding to it.
- Refer to files by relative path, so the agent finds them in the pattern folder.

## Current patterns

- [`dynamic-ownership`](dynamic-ownership) — Let teams form and dissolve without editing team membership or ownership files by hand. A temporary team (a swarm) is linked to a service in Port, and the members of the team it maps to follow automatically. Every change is recorded. The pattern is generic: it syncs membership to whatever system the customer uses for teams and users. The included example syncs to GitHub teams and `CODEOWNERS`. Customers who use another system, such as ServiceNow or Okta, need their own adapter.
- [`user-story-refinement`](user-story-refinement) — Turn rough user story requests into stories a team can build and measure. Anyone submits a request in their own words, and an AI agent interviews them in three short rounds, then saves a refined story with a before and after, a success metric and return estimate, an impact and effort rating, and Gherkin acceptance criteria. Uses blueprints, scorecards, workflows, an AI agent, a skill, and pages, all in Port.

## Adding a pattern

Before you add a folder here, check that it meets the definition above. Ask whether it combines several pillars, whether it solves a complex use case, and whether it fits more than one customer. If it only sets up a foundational concept, it belongs in the documentation or in a reference architecture instead.
