# User story refinement

Turn rough user story requests into stories a team can build and measure. Anyone can submit a request in their own words. An AI agent in Port interviews the requester in three short rounds and saves a refined story. Each refined story has a clear before and after, a success metric with a return estimate, an impact and effort rating, and acceptance criteria in Gherkin. A dashboard shows waiting requests, refined stories, and where each story sits on the impact and effort matrix.

Setup is in the [guide](GUIDE.md). What each file is: [port-config/README.md](port-config/README.md).

## How it works

```mermaid
flowchart LR
  person[Person] -->|"form or chat"| submitWf[submit_user_story]
  submitWf --> requestBp[user_story_request]
  person -->|chat| agent[user_story_refiner agent]
  agent -->|load_skill| skill[user-story-refinement skill]
  agent -->|trigger_run| saveWf[save_user_story]
  saveWf --> refinedBp[user_story_refined]
  saveWf -->|links| requestBp
  dashboard[User Story Refinement dashboard] --> agent
```

1. **Submit.** A person runs **Submit User Story Request**, or tells the agent their story in chat. Either way the request is saved first, exactly as written.
2. **Refine.** The agent follows the `user-story-refinement` skill: about 15 questions in three rounds, 10 to 15 minutes. Drafts appear in the question itself, so the person confirms or corrects them in one click.
3. **Review and save.** The agent shows the whole story as a formatted message, asks to save it, and saves it through **Save Refined User Story**. That workflow links the story to its requests and adds each request's requester to the story.
4. **Prioritize.** The story page shows the readable refined story and the original request. Scorecards show how ready each request and story is, and the dashboard places stories on the impact and effort matrix.

The skill's own [README](port-config/skills/user-story-refinement/README.md) explains the interview, the scoring, and the design decisions.

## Requirements

- Port AI enabled, with access to AI agents (`_ai_agent`) and skills (`_ai_skill`).
- Workflows enabled in the organization.
- The Port CLI with the `port api workflows` commands. They are on the CLI's `main` branch and not yet in a release (v0.5.0 is the latest).
- No outside systems. The pattern uses only Port, so it has no `adapters/` folder.

## Limits

- **Drafts are plain text.** Port's question box shows one paragraph of plain text. Port can also hide a short chat message that is sent together with a question, so drafts go in the question itself rather than in a formatted message. Only the final review, which is long and formatted, appears as a chat message.
- **The return estimate uses industry defaults.** Hourly cost and ticket cost come from `references/roi-defaults.yaml` in the skill (US figures). Copy a line into `templates/roi.yaml` to use your own rate.
- **No outcome check yet.** The pattern does not compare actual value with the baseline and target after delivery.
- **Extend the data model, not the skill.** To link stories to your own records, such as teams or objectives, add relations to the blueprints and matching inputs to `save_user_story`. The skill reads them at run time.
