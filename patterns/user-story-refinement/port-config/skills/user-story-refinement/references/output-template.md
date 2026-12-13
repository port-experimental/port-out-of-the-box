# Output template

## Request (`user_story_request`)

Read; never edit text. Fields pre-fill interview. Need told in chat → saved first via `submit_user_story`, `request` = person's words. `requester` defaults to runner; someone else's email when asking on their behalf.

| Property | Pre-fills |
|---|---|
| `request` | Original ask, verbatim |
| `role`, `today`, `desired_outcome`, `success_signal` | role, today, after, metric |
| `frequency`, `time_each`, `people_affected` | Same-named questions |
| `impact` | Requester's view; input to recommended impact |
| `requester` relation | `requesters` on story |
| `user_stories` relation | Stories already linked |

## Story (`save_user_story` inputs)

No `story_identifier` → create; with it → update, omitted inputs keep stored values. `request` links a request; one run per linked request.

| Input | Holds |
|---|---|
| `title` | Short outcome, e.g. "Self-service staging databases" |
| `status` | `needs-info`, `refined`, `challenged`, `out-of-scope` |
| `story_statement` | "In order to ..., as a ..., I want ..." |
| `role`, `people_affected`, `frequency`, `time_each`, `wait_time` | Round 1 and 2 answers, ranges per [ranges.yaml](ranges.yaml); `time_each` = hands-on time each time |
| `before`, `after` | Confirmed how it works today, outcome |
| `proposed_solution` | Solution person named |
| `pain_type` | Any of `time`, `risk`, `cost`, `compliance`, `security` |
| `metric`, `evidence_source`, `baseline`, `target` | Measure |
| `hours_per_year`, `value_per_year`, `weeks_saved_per_year` | Return, rounded; `weeks_saved_per_year` = waiting weeks saved |
| `numbers_basis` | `measured`, `estimated`, `mixed` |
| `roi_detail` | Per [show the work](rubric.md#show-the-work) |
| `impact`, `effort` | `high`, `medium`, `low`; `S`, `M`, `L`, `XL` |
| `story_gherkin` | Full [Gherkin story](gherkin.md) |
| `open_questions`, `challenges`, `declined_suggestions` | Resume points; `challenges` also holds out-of-scope reason |
| `requesters` | People beyond linked requests; each linked request's requester added automatically |

Blueprint calculates `quadrant`, counts linked requests and requesters, builds `refined_story` (whole story in [review layout](gherkin.md#review-layout)). Scorecard shows whether refined.

## Local files

No Port → one `<title-slug>.md` per story next to input:

```markdown
---
status: refined
role: Application developer
people_affected: 51 to 200
frequency: Monthly
time_each: 1 to 4 hours
wait_time: 4 to 10 days
pain_type: [time]
impact: high
effort: L
quadrant: big-bet
numbers_basis: mixed
hours_per_year: 3000
value_per_year: 273000
weeks_saved_per_year: 1300
---

# <title>

## Request
> The original request, verbatim.

Then the sections of the [review layout](gherkin.md#review-layout), and declined suggestions.
```
