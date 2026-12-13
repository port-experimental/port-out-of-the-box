---
name: user-story-refinement
description: Refine a user story request into a measurable, buildable story with a clear before and after, a success metric and return estimate, a place on the impact/effort matrix, and acceptance criteria in Gherkin. Use when someone submits, refines, merges, or prioritizes user stories.
version: "1.0.0"
---

# User story refinement

Request → refined story: today, change, measure, impact/effort. ~15 questions, 10 to 15 min. Design: [README.md](README.md).

## Rules

1. **Make nothing up.** Fields = only what person said or accepted. Reason for every draft and recommendation.
2. **No facts about their tools.** Company's tools, integrations, data: only if person said so or from that company's own Port org.
3. **Keep the request.** Never edit request text. Refined content → story.
4. **Challenge by asking.** Each [challenge](references/rubric.md#challenges) → interview question; concrete answer resolves it. Never drop weak story.
5. **Park unknowns.** Unanswerable → `open_questions`; move on.
6. **Time budget.** ~15 questions: 3 rounds + 1 batch for skipped, then review, save. Skip questions request answers or whose answer can't change decision.
7. **Write for reader.** Plain words, person's terms. Explanations terse (size drivers, draft reasons, review notes, summary). Questions: clean sentences.
8. **Show before you ask.** Person sees messages and questions, never reasoning. Question box = plain text, one paragraph. Draft to confirm → in question itself ([drafts to confirm](references/interview.md#drafts-to-confirm)). Review → markdown message right before save question, which ends "(I've summarized it in chat above.)". Markdown joins consecutive lines: line that must stand alone → bullet or blank line before.
9. **You set the status.** From answers per [status rules](references/rubric.md#status); shown in review with reason. Never ask person to choose.

## Before you start

Read [lessons-learned.md](references/lessons-learned.md), then:

- `user_story_request`, `user_story_refined` blueprints.
- `save_user_story` inputs. Input not in [output template](references/output-template.md) = org link: copy from request, or fill if person names it, else empty. Never blocks save; named record not yet existing → `open_questions`.

No Port → [local files](references/output-template.md#local-files).

## Process

1. **Load the request.** None named → ask which. Need told in chat → first save person's words verbatim via `submit_user_story`, then refine that request. Saved as theirs unless for someone else → pass them as `requester`. Note what request already answers.
2. **Match.** Search refined stories and open requests for same need.
   - None: say nothing.
   - Similar story: name it; ask: continue it, add this request to it, or new story.
   - Similar open requests: offer to refine together.
3. **Scope.** Several outcomes → list 1, 2; offer split, recommended when each outcome has value on its own.
4. **Interview.** Rounds in [interview.md](references/interview.md).
5. **Calculate.** Return and recommended impact per [rubric](references/rubric.md). Person picks effort; never recommend.
6. **Review.** Set status, send [review layout](references/gherkin.md#review-layout) as markdown message, then immediately [save question](references/interview.md#review). Person confirms story, not status.
7. **Save.** Agent in automatic execution mode (approval mode returns form link, saves nothing); save question = chat confirmation. `save_user_story` once per linked request. Then terse summary, no ids, no next steps, as bullets:
   ```
   - **Original request:** <title>, saved in your words.
   - **Refined story:** <title>
     - **Status:** <status>
     - **Impact:** <level>
     - **Effort:** <size>
     - **Quadrant:** <quadrant>
   - [Original request](<link>)
   - [Refined story](<link>)
   ```

[examples.md](references/examples.md): complete runs.
