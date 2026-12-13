# User story refinement: guide

How to set up the [user story refinement pattern](README.md) in a Port organization. Every step uses the Port CLI and the files in [`port-config/`](port-config).

## Implement with AI

Copy this prompt into a coding agent, such as Claude Code or Cursor, opened at the root of this repository:

```text
Set up the user story refinement pattern from patterns/user-story-refinement in my Port organization.

1. Read patterns/user-story-refinement/README.md, GUIDE.md and port-config/README.md, and the files they point to.
2. Ask me for the inputs listed under "Inputs" in GUIDE.md. Don't guess them.
3. Work in a sandbox organization first. Run each dry run in GUIDE.md before the real step.
4. Ask me before you create or change anything in Port, and never touch an organization I haven't named.
5. Follow the Steps in GUIDE.md in order, then run every check under "Verify" and show me the results.

You need the Port CLI (with the `port api workflows` commands) and jq. If you have the Port MCP server, you may use it to inspect the organization, but make changes with the Port CLI.
```

## Prerequisites

**Port**
- An organization with Port AI and Workflows enabled. Port AI creates the `_ai_agent` and `_ai_skill` blueprints.
- An Admin role in that organization.
- The organization added to the Port CLI with `port auth login --org <name>`. Check with `port auth status`. Never put credentials in files or prompts.
- None of these identifiers already in use: blueprints `user_story_request` and `user_story_refined`, workflows `submit_user_story` and `save_user_story`, agent `user_story_refiner`, skill `user-story-refinement`, sidebar folder `user_stories`, pages `user_story_refinement`, `user_story_request` and `user_story_refined`.

**Customer systems**
- None. The pattern runs entirely in Port.

**Tools**
- The Port CLI, built from `main` until the next release, because the steps use `port api workflows`. Check with `port api workflows --help`.
- `jq` 1.7 or later.

## Inputs

| Input | Default | Used for |
|---|---|---|
| `ORG` | none | The Port CLI organization name to install into. Every command names it. |

Run the steps from this folder:

```bash
cd patterns/user-story-refinement/port-config
ORG=<your-org>
```

## Steps

1. **Build the skill entity.** Port stores skills as `_ai_skill` entities. This turns the skill folder into one: the `SKILL.md` frontmatter becomes `name`, `description` and `metadata`, its body becomes `instructions`, and every other file becomes an item in `files`.

   ```bash
   (cd skills/user-story-refinement && jq -n -R --rawfile md SKILL.md '
     ($md | capture("^---\n(?<fm>.*?)\n---\n+(?<body>.*)$"; "m")) as $s
     | ($s.fm | [splits("\n") | capture("^(?<key>[a-z-]+): *\"?(?<value>.*?)\"?$")] | from_entries) as $f
     | {identifier: $f.name, title: "User Story Refinement", blueprint: "_ai_skill",
        properties: {name: $f.name, description: $f.description, instructions: $s.body,
          metadata: {version: $f.version},
          files: ([inputs | {path: input_filename, line: .}] | group_by(.path)
            | map({path: .[0].path, content: (map(.line + "\n") | add)}))}}
   ' README.md references/* templates/*) > /tmp/user-story-refinement-skill.json
   ```

   Result: an entity with 11 files, `README.md` and everything under `references/` and `templates/`.

2. **Bundle the definitions.** Port's import reads one file, so combine the blueprints, scorecards, agent, skill, sidebar folder and pages into one bundle. The workflows go in separately.

   ```bash
   jq -n --slurpfile skill /tmp/user-story-refinement-skill.json \
     'reduce inputs as $d ({}; .[input_filename | split("/")[-2]] += [$d])
      | .entities += $skill | ._folders = .folders | del(.folders)' \
     definitions/blueprints/*.json definitions/scorecards/*.json definitions/entities/*.json \
     definitions/folders/*.json definitions/pages/*.json > /tmp/user-story-refinement.json
   ```

   Result: a JSON file with `blueprints`, `scorecards`, `entities`, `_folders` and `pages` keys.

3. **Blueprints and scorecards.** Dry run, then import.

   ```bash
   port import -i /tmp/user-story-refinement.json --include blueprints,scorecards --target-org "$ORG" --dry-run
   port import -i /tmp/user-story-refinement.json --include blueprints,scorecards --target-org "$ORG" -y
   ```

   Result: 2 new blueprints and 2 new scorecards. Port also creates an entity page for each blueprint.

4. **Workflows.**

   ```bash
   port api workflows create --data definitions/workflows/submit_user_story.json --org "$ORG"
   port api workflows create --data definitions/workflows/save_user_story.json --org "$ORG"
   ```

   Result: **Submit User Story Request** and **Save Refined User Story**. If a workflow already exists, run `port api workflows update <identifier> --data <file> --org "$ORG"` instead.

5. **Agent, skill and pages.** Dry run, then import.

   ```bash
   port import -i /tmp/user-story-refinement.json --include entities,pages --target-org "$ORG" --dry-run
   port import -i /tmp/user-story-refinement.json --include entities,pages --target-org "$ORG" -y
   ```

   Result: 2 new entities (the **User Story Refiner** agent and the `user-story-refinement` skill) and a **User Stories** sidebar folder holding 3 new pages: the **User Story Refinement** dashboard, then the **User Story Request** and **User Story Refined** catalogs. The import skips the two entity pages because they already exist.

6. **Entity page layouts and folder icon.** Replace the default entity pages from step 3 with the pattern's layouts, and set the folder icon, which the import leaves out. The page update API doesn't accept `type` or `requiredQueryParams`, so drop them.

   ```bash
   for p in user_story_refinedEntity user_story_requestEntity; do
     jq 'del(.type, .requiredQueryParams)' definitions/pages/$p.json > /tmp/$p.json
     port api pages update $p --data /tmp/$p.json --org "$ORG" -y
   done
   port api call /sidebars/catalog/folders/user_stories -X PATCH --data "$(jq -c '{icon}' definitions/folders/user_stories.json)" --org "$ORG"
   ```

   Result: the story page has **Refined Story** and **Original Request** tabs, the request page shows the request text in its overview, and the **User Stories** folder has its icon.

   The folder lands at the top of the sidebar. To place it after another item, run `port api call /sidebars/catalog/folders/user_stories -X PATCH --data '{"after": "<item-identifier>"}' --org "$ORG"`. Port moves the other items to make room.

## Verify

| Check | Command | Expected |
|---|---|---|
| Blueprints | `port api blueprints get user_story_refined --org "$ORG"` | Calculation properties `quadrant`, `refined_story` and `requester_count` |
| Scorecards | `port api scorecards list -b user_story_refined --org "$ORG"` | `user_story_quality`; with `-b user_story_request`, `user_story_request_readiness` |
| Workflows | `port api workflows get save_user_story --org "$ORG"` | The workflow, with 10 nodes |
| Agent | `port api entities get _ai_agent user_story_refiner --org "$ORG"` | Status `active` |
| Skill | `port api entities get _ai_skill user-story-refinement --org "$ORG"` | 11 files |
| Pages | `port api pages get user_story_refinement --org "$ORG"` | `parent` is `user_stories`; the catalog pages `user_story_request` and `user_story_refined` follow it |

Then do one run in the Port UI. Open the **User Story Refinement** dashboard and tell the agent a story, for example "Developers should get a staging database without filing a ticket." Expect:

- The request is saved first, and a new entity appears in **Requests Awaiting Refinement**.
- About 15 questions in three rounds. Drafts appear in the questions, for example "How it works today (my take so far): ...".
- A formatted review, then "Save this story?".
- After you say yes: the story appears in **Refined User Stories**, linked to its request, and the summary links both.

## Clean up

Delete the request and story entities first, because a blueprint can't be deleted while it has entities:

```bash
port clear --entities --blueprint user_story_refined --blueprint user_story_request --org "$ORG"
```

Then delete everything else in reverse order:

```bash
port api pages delete user_story_refined --org "$ORG" -f
port api pages delete user_story_request --org "$ORG" -f
port api pages delete user_story_refinement --org "$ORG" -f
port api call /sidebars/catalog/folders/user_stories -X DELETE --org "$ORG"
port api entities delete _ai_agent user_story_refiner --org "$ORG" -f
port api entities delete _ai_skill user-story-refinement --org "$ORG" -f
port api workflows delete save_user_story --org "$ORG" --force
port api workflows delete submit_user_story --org "$ORG" --force
port api blueprints delete user_story_request --org "$ORG" -f
port api blueprints delete user_story_refined --org "$ORG" -f
```
