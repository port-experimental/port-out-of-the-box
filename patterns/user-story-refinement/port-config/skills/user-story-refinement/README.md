# User story refinement

Turns user story requests into refined stories that a team or a software factory can build and measure. The agent reads [SKILL.md](SKILL.md); this file is for people.

## How it works

1. **Refine.** On the **User Story Refinement** dashboard, tell the agent your user story, or pick a waiting request. A story told in chat is saved first as a request, in your words. The agent then interviews you in three short rounds: about 15 questions, 10 to 15 minutes.
2. **Save.** The agent saves the refined story through **Save Refined User Story** and links it to its requests. The story page has tabs for the original request and the whole refined story, right after Overview. Scorecards show how ready each request and story is.

To ask for a story without chatting, run **Submit User Story Request**. Only "What do you want to be able to do?" is required; the other fields speed up refinement. "Requested by" defaults to you; change it to ask on someone else's behalf.

A refined story has a clear before and after, a success metric with a return estimate, an impact and effort rating, and acceptance criteria written in Gherkin.

## What it needs in Port

| Resource | Purpose |
|---|---|
| `user_story_request` blueprint and readiness scorecard | Submissions, kept as written |
| `user_story_refined` blueprint and quality scorecard | Refined stories. The `refined_story` calculation property builds the readable view shown on the story page. |
| `submit_user_story` workflow (Submit User Story Request) | Saves every request in the person's words, from the form or from the start of a chat |
| `save_user_story` workflow (Save Refined User Story) | The agent's governed write. It adds each linked request's requester to the story, and runs as the person chatting, so it stays open to members. |
| Refinement agent and dashboard | The interview |

Add relations to either blueprint, and matching inputs to `save_user_story`, to link stories to your own records, such as teams or objectives. The skill fills them when the request names them and saves without them otherwise.

Locally, run `/user-story-refinement` in Claude Code or Cursor, or `$user-story-refinement` in Codex. Without Port, it writes Markdown files.

## Design decisions

- **One skill, any org.** The skill reads the org's blueprints and workflow inputs at run time, so each org extends the data model, not the skill.
- **Requests stay as written.** Refined stories live in their own blueprint. Several requests can merge into one story, which shows demand; one request can split into several stories.
- **Short by design.** One idea per question, numbers as ranges, recommendations accepted in one click, and no question whose answer can't change the decision.
- **Nothing made up.** Every field is stated or accepted by the person, and every number is marked measured or estimated. The skill never states what tools a company has unless the person said so.
- **No effort estimate from us.** The person picks the t-shirt size from a scale with durations, so the size is never read as Port's official estimate.
- **Show the work.** The return lists each input, the number used and its source, then the arithmetic with units, so anyone can check it.
- **Every draft shown with its question.** Port can hide a short message sent with a question, so each draft goes in the question itself as one short paragraph. The review is long and formatted, so it goes in a markdown message right before the save question, which says it's summarized above.
- **Status is never chosen.** The agent sets it from the answers and shows its reason. A person who answers every question concretely gets a refined story.
- **Concerns become questions.** A story that only gathers data, or bundles outcomes, gets a question during the interview instead of a challenge at the end. A concrete answer resolves it.
- **Built to hand off.** Gherkin acceptance criteria give a build team or coding agent checks it can verify.

## Research behind it

- [Example Mapping](https://cucumber.io/blog/bdd/example-mapping-introduction/): time-boxed refinement, with unknowns parked.
- [How to Measure Anything](https://www.oreilly.com/library/view/how-to-measure/9780470539392/ch05.html): ranges as valid measurements.
- [Lean UX hypothesis statements](https://www.senseandrespond.co/blog/hypothesis-statements-user-stories): every story names its success signal.
- [Feature Injection](https://lizkeogh.com/2008/05/14/rip-as-a-i-want-so-that/): value first in the story statement.
- [INVEST](https://agilealliance.org/glossary/invest/): valuable, small, testable stories.
- [Writing better Gherkin](https://cucumber.io/docs/bdd/better-gherkin/): declarative scenarios.

## Open items

- **Outcome check.** After delivery, compare the actual value with the baseline and target, at 30 or 90 days.

## Changing the skill

Record general lessons in [references/lessons-learned.md](references/lessons-learned.md). When a lesson repeats, change the rubric, interview, or template instead.
