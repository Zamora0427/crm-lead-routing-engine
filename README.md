# CRM lead routing engine

One prospect submits a second form in another territory. Should a second rep get the lead? Open the ledger, select **Q04** and trace the decision back to Q01.

**[Download the project](https://github.com/Zamora0427/crm-lead-routing-engine/archive/refs/heads/main.zip)** · Extract the ZIP and open `index.html` in a modern browser. No sign-in, server or API keys.

![Interactive routing ledger showing a duplicate inquiry, the ownership decision and team workload](preview.jpg)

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

[Eight tests](routing.test.js) exercise replay safety, explicit ownership, identity matching, malformed inputs, opt-outs, workload caps, rotation and repeatability.

## Project notes

Anthony Zamora selected the use case and project direction. OpenAI Codex assisted with implementation, fictional data, tests and documentation. All records and outcomes are illustrative. No customer data, employer code or production configuration is included.

[Anthony Zamora’s portfolio](https://agency.zamoramarketing.com/marketing-portfolio?view=lab#crm) · [GitHub profile](https://github.com/Zamora0427)
