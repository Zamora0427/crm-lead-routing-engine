# CRM lead routing engine

One prospect submits a second form in another territory. Should a second rep get the lead? Open the ledger, select **Q04** and trace the decision back to Q01.

![AZ · Business Automation Playbooks · CRM Lead Routing](banner.svg)

**[Download Interactive Demo](https://github.com/Zamora0427/crm-lead-routing-engine/raw/refs/heads/main/demo.zip)** · Unzip and open `crm-lead-routing-engine.html`. Choose **Quick tour** to jump to each control. The sample runs locally with fictional data.

**[Download the playbook](https://github.com/Zamora0427/crm-lead-routing-engine/archive/refs/heads/main.zip)** · Extract the ZIP and open `index.html` in a modern browser. No sign-in, server or API keys.

![Interactive routing ledger showing a duplicate inquiry, the ownership decision and team workload](preview.jpg)

## Reusable playbook: assign every eligible lead once

**Use this when:** New inquiries are assigned twice, reps receive leads outside their territory or capacity, unavailable reps receive new work, or inbound automation overwrites an existing owner.

**Starting point:** [routing.js](routing.js) contains the routing decisions; [routing.test.js](routing.test.js) supplies test cases. The browser is an ordered simulation, not a durable live integration.

### Implementation worksheet

| Decision | Example starting point |
| --- | --- |
| Intake | Website form or CRM lead-created event |
| Event / contact identity | Stable source event ID and CRM contact ID crosswalk |
| Existing ownership | Preserve a valid owner; exceptions require review |
| New lead | Eligible territory, available rep, workload cap; round robin or least loaded |
| Consent and exclusions | Verify channel permissions; hold ambiguous records |
| Evidence | Event ID, matched contact, rule version, owner, reason, timestamp |

### Implementation workflow

1. Document assignment rules, active rep roster, hours, capacity, territories, existing owner exceptions and consent.
2. Validate and persist each inbound event; prevent replay and conflicting updates. Use a CRM identity strategy validated against real duplicate cases.
3. Select eligible owners; reserve a slot atomically, write with concurrency protection, and reconcile ownership before retry. Send exceptions to manual review.
4. Test disposable contacts with outbound automation disabled. Compare counts and assignment reason against the existing process.
5. Roll out with monitoring for unassigned contacts, duplicate notifications, skewed assignments and owner changes. Maintain a reversible switch.

### Sample implementation prompt

Use this copy-and-paste prompt with the downloaded example. It is reference text, not a live AI connection.

```text
Design a reliable lead routing workflow for [business] in [CRM]
using [form sources and automation platform]. Duplicate inquiries,
incorrect territory assignment and unexpected owner changes are
causing follow-up problems.

Read routing.js and routing.test.js as an offline reference.
Start with planning. Confirm the real event and contact identifiers,
territories, availability, capacity, eligible reps, consent, DND and
existing owner exceptions. Verify provider capabilities using official
documentation rather than assuming the demo matches a live platform.

Return a business rule table, field map, assignment architecture,
durable event deduplication, concurrency-safe routing and review queue.
Preserve ownership of an existing contact unless approved rules allow
reassignment; do not consume an extra slot for a repeat inquiry.
Keep all permissible leads accounted for even when no eligible rep exists.

Build in a sandbox using synthetic fixtures. Test replay, duplicate
contacts, malformed events, opt-outs, full teams, away reps and
simultaneous inquiries. Compare actual assignment counts and reasons
to expected results. Provide setup, monitoring and rollback steps.
Do not activate an external workflow or send messages until I approve.
```

### Acceptance checklist

- Duplicate submissions preserve ownership and do not consume extra capacity.
- No ineligible or unavailable rep is assigned; exceptions are visible.
- Concurrent events do not race for the same capacity slot.
- Consent, opt-out and ownership changes follow approved rules.
- Every event has an auditable outcome before production rollout.

## Try a custom batch

1. Choose **Team limits** and open **Edit team and sample leads**. Move Rae to West, raise her limit to 4 and mark Luca away. The ledger recalculates immediately. Rae has one slot left. A fixed capacity in the top bar overrides the individual limits.
2. Add event 12 for Sample 1 in West with Rae as the requested owner. Add the same number and fields to see a replay. Change the territory but keep number 12 to send a conflict to review. Try a new number with permission off.
3. **Undo last** removes the last added event. Add up to 50 fictional events per batch. **Export ledger** saves JSON with delivery order, event number, contact code, region, permission, requested owner, outcome and assigned rep. Contact codes are local to the batch. The export omits addresses, notes and traces.

Inputs are limited to fictional choices. All edits are in memory. Reset or reload to return to the original batch. A downloaded file stays on your device.

## Explore the rules

1. Switch on **Ivy is away**. The first West lead moves to Luca. Its duplicate follows the existing owner without consuming another slot.
2. Set **First lead’s owner** to Finn. A cross-territory exception goes to review.
3. Reset, select Ivy as the first owner and compare **Round robin** with **Least loaded**. A manual assignment adds load without advancing the rotation.
4. Select the last event. Replaying the first event has no effect on rep workloads.

```mermaid
flowchart LR
  A[Form event] --> B{New ID?}
  B -->|No| C[Replay or conflict]
  B -->|Yes| D{Valid and permitted?}
  D -->|No| E[Reject or hold]
  D -->|Yes| F{Known contact?}
  F -->|Yes| G[Preserve owner]
  F -->|No| H[Territory and capacity]
  H --> I[Assign or review]
```

## Implementation

[The engine](routing.js) replays twelve synthetic events with separate maps for event IDs and canonical email addresses. The same ID with different data triggers review. Email matching trims whitespace and ignores case. The consent check happens before owner lookup. Unknown territories, full teams and unavailable named owners all fail to manual review.

[The interface](app.js) reruns the pure function whenever a rule changes. State resets on reload. This illustrates one ordered batch. Concurrent writes, a durable deduplication store, real consent management and CRM connectors are outside its scope.

## Verification

Node.js 22 or later, no dependency installation.

```sh
node --test
```

The [automated tests](routing.test.js) exercise replay safety, explicit ownership, identity matching, malformed inputs, opt-outs, workload caps, rotation, sample validation and redacted exports.

## Example scope

Inspired by real-world CRM lead-routing scenarios involving duplicate inquiries, existing ownership, territory rules and rep availability. All records and outcomes are illustrative. No customer data, employer code or production configuration is included.

[Anthony Zamora’s portfolio](https://agency.zamoramarketing.com/marketing-portfolio?view=lab#crm) · [GitHub profile](https://github.com/Zamora0427)

## Check the download

In the full project folder, run `python -m unittest -v test_demo` with Python 3.10 or newer. It compares the single-file demo with the source and checks the tour links. After editing the included files, run `python test_demo.py --build` to refresh the ZIP. No dependencies or network connection are needed.

## Related playbooks

- [Test what happens before a lead reaches the ledger](https://github.com/Zamora0427/crm-integration-lab) · CRM Integration Lab
- [Trace the next step from intent to deal stage](https://github.com/Zamora0427/revops-automation-lab) · RevOps Automation Lab
