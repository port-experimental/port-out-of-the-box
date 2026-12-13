# Port configuration

What the [user story refinement pattern](../README.md) creates in Port. The [guide](../GUIDE.md) has the commands and the order.

Every file is a raw Port definition, as the Port API returns it, with read-only fields (`createdAt`, `updatedBy` and so on) removed. They do not depend on any tool, so an agent or a script can apply them through the Port API.

| Path | What it is |
|---|---|
| `definitions/blueprints/user_story_request.json` | Requests, kept in the requester's words. `refinement_status` shows `waiting` until a story links the request. |
| `definitions/blueprints/user_story_refined.json` | Refined stories. `quadrant` places the story on the impact and effort matrix, and `refined_story` builds the readable view on the story page. `request_count` counts linked requests. |
| `definitions/scorecards/user_story_request_readiness.json` | How much a request already describes: Submitted, Described, Measurable |
| `definitions/scorecards/user_story_quality.json` | How complete a story is: Draft, Basic, Refined |
| `definitions/workflows/submit_user_story.json` | **Submit User Story Request**: saves a request from the form, or from the agent at the start of a chat |
| `definitions/workflows/save_user_story.json` | **Save Refined User Story**: the agent's only write. It creates or updates the story, links the request, and adds the request's requester to the story. |
| `definitions/entities/user_story_refiner.json` | The **User Story Refiner** agent (`_ai_agent` entity). Its prompt covers tool mechanics only, and it loads the skill by name. It can trigger only the two workflows above. |
| `definitions/folders/user_stories.json` | The **User Stories** sidebar folder, which keeps the dashboard and both catalogs together |
| `definitions/pages/user_story_refinement.json` | The **User Story Refinement** dashboard: the agent, the submit form, waiting requests, refined stories, the impact and effort matrix, and the quality chart |
| `definitions/pages/user_story_request.json` | The **User Story Request** catalog: every request, with its readiness and refinement status |
| `definitions/pages/user_story_refined.json` | The **User Story Refined** catalog: every story, with its quality, quadrant and return estimate |
| `definitions/pages/user_story_refinedEntity.json` | The story page, with **Refined Story** and **Original Request** tabs |
| `definitions/pages/user_story_requestEntity.json` | The request page |
| `skills/user-story-refinement/` | The skill the agent follows, as a regular skill folder: `SKILL.md`, `references/` and `templates/`. The guide turns it into an `_ai_skill` entity, the form Port loads skills from, so the folder stays the only copy. |

## Notes

- **Order matters.** Blueprints and scorecards come first, then the workflows, then the agent, skill and pages, because each refers to what came before.
- **Entity pages already exist.** Port creates `user_story_refinedEntity` and `user_story_requestEntity` with the blueprints, and `port import` skips pages that exist. The guide replaces their layouts with `port api pages update`.
- **The folder icon is set separately.** `port import` creates folders without their icon, so the guide sets it afterward.
- **The two blueprints refer to each other.** `user_story_request.user_stories` points at `user_story_refined`, and `request_count` on `user_story_refined` counts back through it. `port import` creates both before it adds relations and aggregations.
