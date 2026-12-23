# 37: Run the execution build on macOS, Linux and Windows

**Stage:** Stage 4: practice with code execution

**Blocked by:** 33, 35

**Status:** needs-triage

**Sources:** PRD §11 scenarios 29 (line 454), 30 (line 455); [technical design](../../dsh-learn/technical-design.md) §3.2 (lines 75–85), §9 (lines 354–359), §10 (lines 360–378), §3 (lines 43–58)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §3.2, §9, §10; scenarios 29, 30

**Shares:** TD §3

**Tickets:** about 5–6.

## Context

The Linux demo does not prove support on three host platforms. The optional execution build must preserve course data and consent through lifecycle operations on each supported OS.

## Goal

Verify the core plugin and approved runner lifecycle on macOS, Linux and Windows, with gaps and unsupported platforms reported rather than inferred away.

## Scope

- Keep common exercise/result rules independent of the host. Distinguish macOS, Linux, Windows and unsupported hosts; do not require Linux-only tooling on every host. Verify host paths and ownership (including spaces/Unicode), process stop/recovery and the chosen Docker endpoint, actual Linux-container capability and supported architecture. A CLI present on disk is not readiness.
- Run the platform matrix for PRD scenario 30 and TD §10 points 13–14 only: core install, explicit consent/refusal, real correct/wrong/syntax or compile-error checks for Python, Go and TypeScript, profile add/remove, stop, update and owned-only cleanup. Pin versions of the server/runners/images/dependencies and preserve applicable notices. Validate updates against reference exercises before switching; active runs and stored results retain their versions.
- Later enablement/disablement honors saved choice without rewriting prepared lessons, grades or attempts. Check local unavailable-profile behavior for existing exercises, not archive import or generation.
- **Technical questions for the prerequisite:** Which minimum OS versions, Linux distributions, CPU architectures and native installer/runtime prerequisites are accepted? The three host OS targets are settled; record a blocked platform if an appropriate test runtime is unavailable.

## Dependencies

- Blocking: [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md) — consumes the isolation, unavailable-runner, limit and cleanup guarantees to check on all platforms.
- Blocking: [Add and remove languages through the agent](35-languages-add-remove.md) — supplies add/remove only. This Task owns update and proof that active runs and existing results survive it.
- Inherited: [Choose and install the optional execution build](31-execution-build-consent.md) and [Run and submit code in the panel](32-run-submit-code.md) — consume the approved install/refusal and real check flows.
- Required delivery evidence, not start blockers: [Generate executable exercises with checked tests](34-executable-generation.md#acceptance-criteria) proves generated tests and a compatible profile via reference-solution execution before readiness (TD §10 point 12). [Import a course and onboard its recipient](43-import-course.md#acceptance-criteria) proves import after a saved refusal with an unavailable profile and no hidden install or rewrite (TD §10 point 9; PRD scenario 29). [Review the coverage of the PRD and the technical design](44-coverage-review.md) cross-checks both results against the platform matrix evidence.

## Acceptance Criteria

- [ ] Later enablement/disablement does not rewrite prepared work, attempts or scores and does not install implicitly after refusal or without an answer.
- [ ] Each of macOS, Linux and Windows reports Pass, Fail or Blocked with evidence for each scenario 30/TD §10 points 13–14 check, including real correct, wrong and syntax/compile-error cases for each declared base language. Confirm each claimed architecture separately. Failed or blocked checks do not establish support.
- [ ] Validated pinned updates preserve active work and existing results; cleanup removes only owned resources and release artifacts preserve applicable notices.

## Testing

Run `pnpm run check` on each target OS for offline verification. Use separate authorized disposable environments and harmless fixtures on each compatible Docker runtime for real checks, including permissions, limits, timeout and owned-only cleanup. Record OS, architecture, phase and result, with a reason for each failure or block. Include spaces/Unicode paths.

## Out of Scope

New language support is [Add and remove languages through the agent](35-languages-add-remove.md), archive import/onboarding is [Import a course and onboard its recipient](43-import-course.md), and the owner's active DSH is not a test target.
