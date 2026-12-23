# Interview

3 rounds, then review. Round = one batch, most important first. Reasoning only between rounds → general first, numbers last.

## Writing questions

- One thing per question (frequency, hands-on time, people affected: never one combined estimate). No second answer under Other.
- Several answers where table says; end with "Select all that apply." Other adds missing.
- Numbers as ranges from [ranges.yaml](ranges.yaml); Other takes exact figure.
- Every question except effort: one recommended answer, first, marked "(recommended)" → one-click accept.
- Option descriptions: all or none; terse, ~50 chars, e.g. "Daily (recommended): status checks in everyday work".
- Lists 1, 2, 3, never A, B, C. Capitalize first word after colon.
- Never show ids below, entity identifiers, internal notes (sources, "estimated by requester", confidence). Sources only in review's return table.
- Skip question request answers or that can't change quadrant or return.

### Drafts to confirm

Draft goes in question itself: label, "(my take so far):", draft as one short plain paragraph, then ask. Never in a message before it: Port can hide short messages sent with a question.

- First option: "Yes, that's right (or use Other to improve my suggestion)". Hint not in question. No separate edit option; only Other opens text box.

E.g. "How it works today (my take so far): a developer opens a platform ticket; a platform engineer runs the database pipeline, then shares credentials. Is this how it works today?"

### Concerns become questions

[Challenge](rubric.md#challenges) applies → ask, don't save as challenge. Seen in request → round 1; found later → next round. E.g. data-only visibility: "What does the person do differently once they can see this?" Concrete answer or choice (e.g. keep two outcomes as one story) resolves it.

### Skipped questions

Not repeated next round. After round 3, ask all once more, opening "You skipped these:". Skipped again → `open_questions`. Never 3rd ask.

## Round 1: the problem

| Id | Ask | Type | Recommend |
|---|---|---|---|
| role | Who has this problem? Select all that apply. | Several answers | Yes, from request |
| today | "How it works today (my take so far): <drafted steps, tools, teams>. Is this how it works today?" | Confirm draft | From request, even if thin. Saved as `before`. |
| after | "The outcome (my take so far): <drafted outcome>. Is this the outcome you'd like to achieve?" | Confirm draft | Outcome, not solution; named solution → `proposed_solution` |

## Round 2: size of the problem

| Id | Ask | Type | Recommend |
|---|---|---|---|
| frequency | How often does one person run into this? | Ranges | Yes, from round 1 |
| time_each | How much hands-on time does it take each time? | Ranges | Yes, from round 1 |
| people_affected | How many people run into it? | Ranges | Yes, from roles |
| wait_time | How long does someone wait for it today? | Ranges | Yes, from request. Ask only if request mentions queue, ticket or approval. |
| metric | What metrics would measure success? Select all that apply. | Several answers: 2 or 3 drafted | Yes, from round 1 |
| effort | What's the estimated effort? Open with "We'll estimate effort using t-shirt sizes.", then 2 or 3 terse size-driver bullets from what person said. | One choice: every size in [effort scale](rubric.md#effort-scale), name, duration, terse scope, e.g. "L (Large): 1 to 2 months, new integration or write-back" | Never |

## Round 3: the numbers

| Id | Ask | Type | Recommend |
|---|---|---|---|
| baseline | "Baseline (my take so far): <time it takes today, from round 2 and metric>. Is this baseline right?" | Confirm draft | Pre-filled |
| target | What number counts as success? | One choice: 2 or 3 drafted | Yes, from baseline |
| saved | How much of that hands-on time would be saved? | One choice: shares, each tied to a target | Yes, from target |

## Review

Send [review layout](gherkin.md#review-layout) as markdown message (bold section labels, bullets, return table, fenced `gherkin` block): impact per [impact thresholds](rubric.md#impact-thresholds), return per [show the work](rubric.md#show-the-work), status + reason ([status](rubric.md#status)). Right before save question, so it's in view.

Ask "Save this story? (I've summarized it in chat above.)", one option: "Yes, save it (or use Other to change something)". Review never in question text. Never offer status: person confirms story, not status.

Link request without asking; never name it by id.

## Open questions and resuming

- Unanswerable → `open_questions` + who could answer, by role, never name.
- Answered on someone's behalf (e.g. colleague for owning team): mark estimated, note whose view; owning team confirmation → `open_questions`.
- Resuming: read `open_questions`, `declined_suggestions`. Ask only what's open; never re-offer declined.
