# 63: Stop testing Docker on the learner's computer

**Stage:** Stage 4: practice with code execution

**Blocked by:** 56

**Issue:** #97

**Status:** claimed

**Sources:** owner's decision of 2026-12-26, quoted in Context; [code practice](../../../docs/business-logic/code-practice.md#пределы-и-изоляция): LIMIT-13, LIMIT-15, ENV-34, ENV-36; contracts [`getStatus`](../../../docs/contracts/exercises.md#getstatus), [`putChange`](../../../docs/contracts/exercises.md#putchange), [container of one check](../../../docs/contracts/exercises.md#контейнер-одной-проверки), [causes of unavailability](../../../docs/contracts/exercises.md#причины-недоступности); [What to test](../../../AGENTS.md#what-to-test)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** TD §7; rules LIMIT, ENV

**Tickets:** about 2.

## Context

[Task 56](56-closed-container.md) built a self-check into the product: during an installation, and again after every other version of Docker, the execution server starts containers on the learner's computer and proves thirteen restrictions, one by one. That tests Docker, not our code.

The owner decided on 2026-12-26 to remove it: Docker is tested by its makers. The restrictions stay switched on. His earlier condition LIMIT-13, that tests confirm the restrictions before running and submitting are enabled, is met by the runs recorded in Task 56: 13 of 13 on Docker 29.1.3, Linux amd64, with each of the three base languages as the first one.

## Goal

A learner installs the environment without a self-check of Docker, and an update of Docker closes nothing. Every container still starts with all restrictions.

## Scope

- **Remove from the execution server** the proof of the restrictions with its probe programs, evidence, saved results and named failures; the step `verifying-isolation`; the change `verify`; the fields `isolation` and `isolationVerifiedAt` of the status; the refusal `isolation-not-verified`.
- **Keep** every option of the [container of one check](../../../docs/contracts/exercises.md#контейнер-одной-проверки), the check that Docker answers and reports support of the limits (ENV-34), the six control runs of each language (ENV-10), the order of outcomes and the clean-up of own containers.
- **Documents in the same pull request:** the contracts of the execution server and their entities, the rules named below, the technical design §7, and the Tasks that rely on the self-check: 31, 33, 35, 37 and 62.
- Interrupted changes of the kinds that remain recover as before.

## Business logic

| Rules | What this Task does |
| --- | --- |
| LIMIT-13 | Stays in force. Its text names the evidence: tests of this project, recorded for a release, not a check on the learner's computer |
| LIMIT-15 | Replaced under its number: an installation proves the languages by their control runs and does not test the restrictions |
| ENV-36 | Replaced under its number: another version of Docker starts no check and closes nothing |
| ENV-34 | Loses the sentence that the restrictions are checked after the consent |
| LIMIT-03, LIMIT-05, LIMIT-06, LIMIT-14, LIMIT-16 | Unchanged: each has its option in the command that creates a container |

LIMIT-15, ENV-34 and ENV-36 had the status `предложение`. The new texts of LIMIT-15 and ENV-36 are `утверждено`, source: the owner's decision of 2026-12-26.

**States.** The first language goes from `downloading` to `control-runs`. The environment is ready when Docker is available and a language profile is `ready`. The cause `limits-not-verified` keeps one meaning: the common gate of LIMIT-18 is closed, until [Task 33](33-runner-unavailable-limits.md) opens it.

## Data

The private state file of the execution server no longer keeps results of the proof. No release has written such a file, so there is no migration: an unknown field from a development build is treated like any other damaged state.

## Contract

This Task owns no operation. It changes the internal contract of the execution server, which no browser and no agent tool calls: `getStatus` loses two fields, `putChange` one kind and one step, and the errors one code. The caller's rule becomes: a run is allowed when `docker.available` is true and the needed profile is `ready`.

## Dependencies

- Blocking: [Check code in a closed container](56-closed-container.md) supplies the server and the recorded evidence.
- Consumers: [Choose and install the optional execution build](31-execution-build-consent.md) builds the installation without the self-check, so it starts after this Task.

## Acceptance Criteria

- [ ] An installation of the first language goes from the download to its six control runs; no container is started to test a restriction.
- [ ] Another version of Docker changes neither the status nor the availability of a ready language and starts nothing.
- [ ] A test of our own code fails when any option of the container table is missing from the create command, for all three languages.
- [ ] The source, the package and the contracts no longer contain the proof, its probe programs, `verify`, `verifying-isolation` or `isolationVerifiedAt`; Tasks 31, 33, 35, 37 and 62 no longer ask for them.
- [ ] One existing run with real Docker installs a language, reaches `ready` and removes its own containers.

## Testing

- Reuse the present tests of the create command and of the installation; delete the tests of the proof together with its code. Everything except the last criterion runs with a substitute for Docker.
- The last criterion is one run of the existing product test with one language. No study of Docker, no other languages, no repetition of the thirteen restrictions.
- `pnpm run check` and, because the package contents change, `pnpm run check:package`.

## Out of Scope

Weaker restrictions, another container runtime, the control runs of a language, the opening of the gate by Task 33, and anything the learner sees in the panel.

## Comments

- 2026-12-26 — Claimed by dsh-learn-roadmap-63.
