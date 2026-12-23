# Examples

Two complete runs: model and test cases.

## 1. A thin request that becomes a big bet

**Request:** "Developers should get a staging database without filing a ticket." Role: application developers. Frequency: monthly.

**Match:** none → nothing said.

**Round 1** (role in request → skipped)

- How it works today (my take so far): a developer opens a platform ticket; a platform engineer runs the database pipeline, then shares credentials. Is this how it works today? → **Yes, that's right.**
- The outcome (my take so far): a developer gets a staging database the same day, without a ticket. Is this the outcome you'd like to achieve? → **Other: yes, and it should use our existing Terraform module.** Terraform → `proposed_solution`.

**Round 2**

- How often does one person run into this? Monthly (recommended): from request → **accepted.**
- How much hands-on time does it take each time? 1 to 4 hours (recommended): ticket, pipeline, credential handoff → **accepted.**
- How many people run into it? 11 to 50 (recommended): from roles → **51 to 200.**
- How long does someone wait for it today? (request mentions ticket) 1 to 3 days (recommended): ticket queue → **4 to 10 days.**
- What metrics would measure success? Select all that apply. Time to get a staging database (recommended); database tickets per month → **the first.**
- What's the estimated effort? We'll estimate effort using t-shirt sizes. Drivers: new workflow writing to the cloud; more engines later. "S (Small): 1 to 2 weeks" to "XL (Extra large): over 2 months", none recommended → **L (Large).**

**Round 3**

- Baseline (my take so far): 4 to 10 days of waiting, plus 1 to 4 hours hands-on. Is this baseline right? → **Other: about 6 days of waiting, from the ticket system.** (measured)
- What number counts as success? Under 1 hour (recommended); same day; under 2 days → **under 1 hour.**
- How much of that hands-on time would be saved? About 80% (recommended): ticket and manual pipeline run go away → **accepted.**

**Review** (message): impact High (~3,000 h/yr), "Status: Refined (every question answered)". Save this story? (I've summarized it in chat above.) → **Yes, save it.**

```gherkin
Feature: Self-service staging databases
  In order to start testing without waiting for a database
  As an application developer
  I want to get a staging database without a ticket

  # Measure: time to get a staging database, from the ticket system
  # Baseline: about 6 days    Target: under 1 hour

  Rule: Phase 1, Postgres in staging

    Scenario: Developer gets a staging database
      Given I own a service in staging
      When I request a Postgres database for it
      Then the database is ready within 1 hour
      And no ticket is created for the platform team

    Scenario: Request for a service I don't own
      Given I don't own the service
      When I request a database for it
      Then the request is refused with the name of the service owner

  Rule: Phase 2, other engines

    Scenario: Developer gets a MySQL database
      Given I own a service in staging
      When I request a MySQL database for it
      Then the database is ready within 1 hour
```

Pain: time. Return: 12/yr × 125 people × 2.5 h × 80% ≈ 3,000 h/yr × $91/h ≈ $273,000/yr; waiting weeks saved: 1,500/yr × 6 d ÷ 7 ≈ 1,300 wk/yr. Basis: mixed. Big bet; phase 1 = early win.

## 2. A catalog request questioned into a quick win

**Request:** "We need all our services and their owners in one place."

**Match:** another team's open request, "Show service owners on incident pages", same need. Refine together? → **Yes.** Distinct requesters: 2.

**Round 1** (catalog-only concern seen in request → asked here)

- Who has this problem? Select all that apply. → **On-call engineers.**
- What does the person do differently once they can see this? → **Other: on-call engineers find the owning team during an incident.** Concrete → resolved; story built on that action.
- How it works today (my take so far): search chat and wiki for owner → **confirmed.**
- The outcome (my take so far): owning team on incident within a minute → **confirmed.**

**Round 2:** recommended accepted: weekly, 15 to 60 minutes, 11 to 50 people. Metric: time to reach owning team, from incident tool. Effort: none recommended; services and owners already in catalog → driver keeping it small → **S (Small).**

**Round 3:** baseline 15 to 60 minutes (estimated) → confirmed. Target under 5 minutes (recommended) → accepted. Saved ~90% (recommended) → accepted.

**Review** (message): impact High: ~800 h/yr (Medium) + incident risk raises one level. "Status: Refined (every question answered)". Save this story? (I've summarized it in chat above.) → **Yes, save it.**

```gherkin
Feature: Service owners on incidents
  In order to reach the right team fast during an incident
  As an on-call engineer
  I want to see the owning team on every incident

  # Measure: time to reach the owning team, from the incident tool
  # Baseline: 15 to 60 minutes    Target: under 5 minutes

  Scenario: Incident on an owned service
    Given a service has an owning team
    When an incident opens for that service
    Then the incident shows the owning team and its on-call contact

  Scenario: Incident on a service with no owner
    Given a service has no owning team
    When an incident opens for that service
    Then the incident flags the missing owner to the platform team

  Scenario: Owning team changed recently
    Given a service's owning team changed today
    When an incident opens for that service
    Then the incident shows the new owning team, not the previous one
```

Pain: time, risk. Return: 50/yr × 30 people × 0.6 h × 90% ≈ 800 h/yr × $91/h ≈ $74,000/yr. Basis: estimated. Quick win.
