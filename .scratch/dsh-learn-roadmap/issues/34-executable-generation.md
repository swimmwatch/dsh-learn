# 34: Generate executable exercises with checked tests

**Stage:** Stage 4: practice with code execution

**Blocked by:** 32, 17

**Status:** needs-triage

**Sources:** PRD §11 scenarios 28 (line 453); [technical design](../../dsh-learn/technical-design.md) §5 › Генерация заданий под наш движок (lines 215–223), §5 › Связь с согласованным подходом к генерации (lines 224–236)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §5 › Генерация заданий под наш движок, §5 › Связь с согласованным подходом к генерации; scenarios 28

**Tickets:** about 4.

## Context

The availability of a language or example from a source does not prove that the local runner can grade it. Preference and readiness can change during long preparation.

## Goal

Publish executable exercises only after working tests are verified on a compatible profile, and let the learner decide if that capability is necessary for the course goal.

## Scope

- Read saved choice and compatible server/profile readiness as separate inputs from trusted plugin state when planning and preparing a module; recheck both before publishing. Missing choice does not authorize emitting engine-dependent formats, even on a ready runtime. On refusal exclude only dependent formats and retain positive-score practice. With consent and a technical failure, preserve consent and report the cause. If the limitation materially affects the goal, agree on the next step rather than silently substituting easier work.
- Provide the condition, starter files, versioned tests, reference solution and compatible profile. Reuse [Task 17's](17-prepare-module.md) provenance rules: record exercise origin separately from check origin and distinguish reused, adapted and agent-created work. Do not assume hidden Stepik tests are accessible or portable. Validate reference and alternate correct solutions, representative wrong solutions and edge cases on the local engine before readiness.
- After an initial failed generation check, allow at most two automatic corrections with rechecks; then show the reason and options. Preserve completed parts without declaring a partial module ready. Preparation checks are not learner attempts. Later choice changes affect future preparation, not existing lessons or scores.

## Dependencies

- Blocking: [Run and submit code in the panel](32-run-submit-code.md) — consumes the pinned compatible profile and normalized execution result to validate generated tests.
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) — consumes explicit module preparation and the publication readiness gate.
- Inherited: [Choose and install the optional execution build](31-execution-build-consent.md) — consumes the profile choice and distinction between disabled and technically unavailable.

## Acceptance Criteria

- [ ] Every new executable exercise records compatible versioned files/tests and a pinned compatible profile; exercise and check provenance remain separately identifiable.
- [ ] Readiness requires the expected grading of reference, alternate, wrong and edge fixtures on the engine.
- [ ] After the initial check plus at most two automatic corrections, unresolved practice remains unready and the learner sees the reason and choices.
- [ ] A ready runtime with missing or declined consent emits no engine-dependent exercise; refusal keeps ordinary positive-score practice. Technical failure with consent preserves the choice and reports the cause. A mid-preparation change prevents incompatible publication.

## Testing

Use `pnpm run test` for the choice/readiness cases above, a changed choice or capability mid-preparation, the correction limit and a rejected test contract. On an authorized isolated stand, verify expected results on the real runner with small harmless reference, alternate, wrong and edge fixtures; verify that no learner attempt is written.

## Out of Scope

Language install/remove belongs to [Add and remove languages through the agent](35-languages-add-remove.md), and additional executable format profiles belong to [Solve SQL, data and HTML/CSS exercises](36-web-data-exercises.md). Spaced repetition is deferred.
