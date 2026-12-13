# Rubric

## Refined bar

- **Before:** role, people affected, how it works today, frequency, hands-on time.
- **After:** outcome, no solution.
- **Measure:** metric, evidence source, baseline, target, return estimate.
- **Matrix:** impact, effort.
- **Shape:** story statement, pain type, one outcome (or several person kept together), 3 to 5 scenarios, phases if L or XL.

## Status

Set from answers; show in review with short plain reason; never ask person to choose. Concrete, unambiguous answer to every question → refined.

| Status | When |
|---|---|
| refined | Every question answered concretely; meets bar. |
| needs-info | "I don't know", or question skipped twice; that question in `open_questions`. |
| challenged | Challenge asked; answer stayed vague; challenge in `challenges`. |
| out-of-scope | Person dropped it; reason in `challenges`. |

## Challenges

Ask during interview ([concerns become questions](interview.md#concerns-become-questions)); concrete answer resolves.

- **No measurable pain.** Ask who loses time, money or sleep over it today.
- **Catalog only.** Only gathers data. Ask what decision or action data enables.
- **Feature or integration as story.** Ask what person does differently once it exists.
- **Several outcomes.** Offer split, recommended when each outcome has value on its own; keeping them as one story resolves it.
- **Low impact.** Ask what would raise it.

## Impact thresholds

Recommend highest level any signal reaches. Risk, compliance or security pain can raise one level; say why.

| Level | Hours returned a year | People affected | Distinct requesters |
|---|---|---|---|
| High | 2,000 or more, about one full-time person | Over 200 | 3 or more |
| Medium | 250 to 2,000 | 51 to 200 | 2 |
| Low | Under 250 | 50 or fewer | 1 |

## Effort scale

Show scale; person picks. Never recommend a size: reads as official estimate.

| Size | Name | Scope | Duration |
|---|---|---|---|
| S | Small | Configuration on data already in place: pages, filters, scorecard rules | 1 to 2 weeks |
| M | Medium | Model or mapping changes, plus pages, scorecards, or one automation | 2 to 4 weeks |
| L | Large | A new integration or a write-back workflow | 1 to 2 months |
| XL | Extra large | Several integrations, or AI agents with governance | Over 2 months |

Name size drivers (e.g. write-back workflow, several outcomes) only from what person said.

## Phases

L or XL → phases. Phase = slice of same outcome with value on its own, cut by what person can do at its end. First phase leaves out whatever makes story L or XL.

## Matrix

| | Effort S or M | Effort L or XL |
|---|---|---|
| High impact | Quick win | Big bet |
| Medium or low impact | Nice to have | Resource drainer |

Matrix sets order of work. Never call a story low value.

## Return estimate

Midpoints from [ranges.yaml](ranges.yaml), rates from [roi-defaults.yaml](roi-defaults.yaml), unless org overrides.

- **Hours a year** = frequency × people × hands-on hours × share removed.
- **Value a year** = hours × `engineer_hourly_cost`.
- **Waiting weeks saved a year** = frequency × people × wait days removed ÷ 7. Separate, never money.
- **Share removed** = answer to "How much of that hands-on time would be saved?"
- Each input measured (from a system) or estimated (memory or range); `numbers_basis`: measured, estimated or mixed.
- Round results; call them estimates.

### Show the work

`roi_detail`, and review, in this shape. No sentences. Answer as given → number used. Unit on every number: `/yr`, `people`, `h`, `d`, `wk`, `$/h`.

- **Source:** `requester` for anything person picked or accepted, incl. recommended range; `measured (<system>)`; rate: `default` or `override (<who>, <date>)`.
- **Wait:** row and line only when waiting weeks saved counted; else no row, last line "Wait time: not counted, <reason>."

```markdown
| Input | Value | Source |
|---|---|---|
| How often | Monthly → 12/yr | requester |
| People | 51 to 200 → 125 people | requester |
| Hands-on time each time | 1 to 4 hours → 2.5 h | requester |
| Work removed | 90% | requester |
| Hourly cost | $91/h | default |
| Wait | 4 to 10 days → 7 d, to 1 d | requester |

Ranges → midpoints.

12/yr × 125 people × 2.5 h = 3,750 h/yr today  
× 90% ≈ 3,375 h/yr  
× $91/h ≈ $307,000/yr  
Wait: 1,500/yr × 6 d ÷ 7 d/wk ≈ 1,290 wk/yr
```
