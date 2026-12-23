# 32: Run and submit code in the panel

**Stage:** Stage 4: practice with code execution

**Blocked by:** 31, 24, 26

**Status:** needs-triage

**Sources:** [technical design](../../dsh-learn/technical-design.md) §6 (lines 262–286); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** CODE, C-12

**Owns:** TD §6; screens CODE, C-12

**Tickets:** about 5–6.

## Context

Running code for feedback and submitting for a formal result are distinct learner actions. The optional local execution server evaluates supported code; the plugin owns grading and attempt state.

## Goal

Let the learner edit, run and submit Python, Go or TypeScript in the panel, with durable input and one grade per completed submission.

## Scope

- Show only compatible checked profiles for the task. Autosave code and stdin; Run shows execution output without grading, while valid Submit freezes the solution, task/test versions and profile. A later edit never changes the submitted snapshot. Enforce the attempt limit on Submit.
- The plugin Host checks permissions and delegates to the local server. The server pins the execution profile for the operation, runs the relevant tests and returns a bounded, validated result tied to the captured inputs. Only the necessary exercise files enter the runner. The browser does not manage Docker or arbitrary host resources; the plugin saves the result before applying task criteria and the course's best/last rule.
- Separate tests failed, learner compile/runtime errors, diagnosed limits, known technical failure and unknown outcome. Do not infer pass/fail from an exit code; partial points follow stated criteria, not automatically a test ratio. Show diagnostics as safe text. Recover an unknown result through the same submission; duplicate delivery adds no attempt or points.
- This slice is accepted only with harmless fixtures on an isolated stand. Learner Run/Submit with untrusted submissions stays disabled until [Task 33](33-runner-unavailable-limits.md) verifies host isolation and result trust. This release gate does not block the fixture slice.
- Follow `CODE` and C-12. [Handoff Note 6](../../design-workflow-2026-11-12/final-handoff.md#handoff-note-6) names the 640 px code `6355b972-e08b-8059-8008-f1051e8b5ff5`, Run pending `f0c9a63a-0f71-80d0-8008-f3372aa6ad43`, Submit pending `f0c9a63a-0f71-80d0-8008-f33755adc798` and same-result status read `f0c9a63a-0f71-80d0-8008-f3375996e701`; use the [state index](../../design-preparation-2026-11-17/handoff-state-index.json) for all assigned states.

## Dependencies

- Blocking: [Choose and install the optional execution build](31-execution-build-consent.md) — consumes consent and compatible server/profile readiness.
- Blocking: [Limit and count attempts](24-attempts-limits.md) — consumes attempt limits, history and the policy that a technical failure spends no attempt.
- Blocking: [Count the best or the last result and continue](26-best-or-last.md) — consumes the effective best/last result and completion calculation applied after a persisted result ([TD §6](../../dsh-learn/technical-design.md#L262-L285), line 270).

## Acceptance Criteria

- [ ] Run does not create an attempt, score or completion; Submit uses the frozen version and adds at most one result, even after unknown-outcome recovery or duplicate delivery.
- [ ] Benign correct, wrong, compile/runtime-error and timeout fixtures are classified per TD §6 without an invented grade on technical failure.
- [ ] The assigned editor, pending and error states match `CODE`; the attempt limit prevents the next formal submission.
- [ ] Code and stdin survive errors and restarts; delayed feedback still belongs to the submitted snapshot.

## Testing

Use `pnpm run test` for panel and Host result/attempt integration with harmless fixtures, covering reconnect, duplicate delivery, limits and safe text rendering. On an authorized isolated stand, check the three languages, both themes and narrow layout with those fixtures only.

## Out of Scope

Unavailable-profile display, production isolation and runtime limits belong to [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md). Other executable formats belong to [Solve SQL, data and HTML/CSS exercises](36-web-data-exercises.md).
