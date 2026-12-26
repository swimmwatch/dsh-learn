# 02: Separate readiness from release admission in guidance

**What to build:** The rules, higher-level contracts and dependent Task descriptions tell the same story as the integrated runtime: the learner's profile is qualified by controls, not by a local restriction self-check; release evidence and the closed common admission gate remain separate.

**Blocked by:** [01](01-qualify-without-self-check.md) integrated, so the descriptions can be verified against its exact internal contract and behavior.

**Status:** ready-for-agent

## Inputs

- [Task 63: behavior and document scope](../../dsh-learn-roadmap/issues/63-no-restriction-check-on-computers.md#L31-L58), [downstream findings and decisions](../../dsh-learn-roadmap/issues/63-no-restriction-check-on-computers.md#L91-L102), [Spec D1–D6 and trace](../spec.md#L20-L50), plus the integrated wire and state result of ticket 01.
- [Practice rules and state table](../../../docs/business-logic/code-practice.md#L46-L50), lines 98–108 and 327–345; [technical design §7](../../dsh-learn/technical-design.md#L348-L369), [ADR 0003](../../../docs/adr/0003-local-practice-execution-boundary.md#L3-L7), and [accepted historical evidence](../../dsh-learn-roadmap/issues/56-closed-container.md#L174-L191).
- [Unavailable reasons and practice read](../../../docs/contracts/exercises.md#L1867-L1897), [environment change states](../../../docs/contracts/exercises.md#L2062-L2084), install/restore/update sections at lines 2100–2255 (read the affected preflight, transitions and calls), and [environment states and reasons](../../../docs/contracts/entities/common.md#L782-L831).
- [Task 31](../../dsh-learn-roadmap/issues/31-execution-build-consent.md#L29-L86), lines 117–157; [33](../../dsh-learn-roadmap/issues/33-runner-unavailable-limits.md#L29-L71), lines 97–115 and 131–172; [35](../../dsh-learn-roadmap/issues/35-languages-add-remove.md#L29-L76), lines 105–109 and 136–181; [37](../../dsh-learn-roadmap/issues/37-platforms-updates.md#L54-L80), lines 96 and 123–154; [62](../../dsh-learn-roadmap/issues/62-rust-exercises.md#L34-L47), lines 68–98. Ranges refer to the planning baseline; use the corresponding sections when milestone dependency entries shift the lines.

## States and designs

Describe existing `control-runs`, `ready`, `error` and `limits-not-verified` semantics; a version change alone is not a transition. No screen IDs, design states, components or snapshot paths.

## Expected changed files

- [Code practice rules](../../../docs/business-logic/code-practice.md), [technical design](../../dsh-learn/technical-design.md), [environment usage contracts](../../../docs/contracts/exercises.md#причины-недоступности), and [contract entities](../../../docs/contracts/entities/common.md#environmentstate), only where they rely on the removed self-check. No new public contract or runtime code.
- The local Task descriptions [31](../../dsh-learn-roadmap/issues/31-execution-build-consent.md), [33](../../dsh-learn-roadmap/issues/33-runner-unavailable-limits.md), [35](../../dsh-learn-roadmap/issues/35-languages-add-remove.md), [37](../../dsh-learn-roadmap/issues/37-platforms-updates.md), and [62](../../dsh-learn-roadmap/issues/62-rust-exercises.md). Preserve their unrelated behavior and all existing blockers, including the milestone blockers now on `origin/main`.

## Acceptance criteria

- [ ] ENV-34 still calls for reading reported capabilities without starting a container before consent; ENV-36 says changing only the version starts no work and closes nothing. LIMIT-15 describes readiness through controls. ENV-36 and LIMIT-15 carry the owner's approved status and date.
- [ ] LIMIT-13, §7, and the unavailability contract distinguish release evidence from local readiness. `limits-not-verified` only denotes the closed common gate, in the existing precedence, and Task 33 still owns opening it. Every create restriction remains required.
- [ ] The affected contracts, entities and Tasks 31/33/35/37/62 agree with ticket 01 on install, restore, update and status. They neither require the removed path nor remove platform or Rust profile release acceptance. Task 56 stays unchanged.
- [ ] Check the document diff against the integrated typed contract and the cited rules, with valid links and whitespace. No new runtime or real-tool test belongs to this ticket.
