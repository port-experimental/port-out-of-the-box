# Gherkin story

Refined story = one Gherkin document. Agent writes; person approves in review.

## Review layout

1. **Before:** role, people affected, how it works today, frequency, hands-on time each time.
2. **After:** outcome, any proposed solution.
3. **Measure:** metric, evidence source, baseline, target.
4. **Return:** hours and value a year, waiting weeks saved, inputs and arithmetic per [show the work](rubric.md#show-the-work), recommended impact + reason.
5. **Matrix:** impact, effort person picked, quadrant. Capitalized level, named size, then [rubric](rubric.md) definition, e.g. "Impact: High (2,000+ hours a year returned, over 200 people affected, or 3+ requesters)", "Effort: L (Large, 1 to 2 months: a new integration or a write-back workflow)".
6. **Story:** Gherkin below; phases if L or XL.
7. **Open questions,** and any unresolved challenge.
8. **Status** you set + short plain reason, e.g. "Status: Refined (every question answered)", "Status: Needs info (people affected skipped)".

Markdown message right before save question; never in question text, never earlier.

## Format

```gherkin
Feature: <title>
  In order to <outcome>
  As a <role>
  I want <capability>

  # Measure: <metric>, from <evidence source>
  # Baseline: <value>    Target: <value>

  Scenario: <main path>
    Given <the state that matters>
    When <one action>
    Then <an observable result>
```

## Rules

- **Value first.** "In order to" = outcome, not feature.
- **Declarative.** Business terms; no clicks, fields, URLs, tool names.
- **One behavior per scenario,** single When.
- **Observable.** At least one Then moves metric.
- **3 to 5 scenarios.** Main path + boundary or failure case. More → split or phase.
- **Phases.** L or XL: one `Rule:` block per phase, own scenarios, first phase first.

## Phased example

```gherkin
Feature: Self-service cloud credentials
  In order to start work without waiting for access
  As an application developer
  I want temporary cloud credentials on request

  # Measure: time to get credentials, from the access request queue
  # Baseline: 1 to 3 days    Target: under 15 minutes

  Rule: Phase 1, staging accounts

    Scenario: Developer gets staging credentials
      Given I own a service with a staging account
      When I request credentials for that account
      Then I receive credentials that expire within 8 hours
      And no access ticket is created

    Scenario: Request for an account I don't own
      Given I don't own a service in the account
      When I request credentials for it
      Then the request is refused with the name of the account owner

  Rule: Phase 2, production accounts with approval

    Scenario: Production credentials need an approver
      Given I own a service with a production account
      When I request credentials for that account
      Then the service owner is asked to approve within 1 hour
```
