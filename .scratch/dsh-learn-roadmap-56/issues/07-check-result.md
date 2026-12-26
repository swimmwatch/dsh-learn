# 07: Return a bounded result from one harmless check

**What to build:** Carry one fixture through the same container lifecycle from request files to bounded report and a classified outcome. Use the existing substituted Docker boundary and the archived report seam, with no learner-facing route.

**Blocked by:** [02](02-runner-outcomes.md) for outcome classification; [06](06-container-lifecycle.md) for the restricted container.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:38–40,44–47,56` — D5–D7, T1/T2 and criterion 3.
- `docs/contracts/exercises.md:2589–2592,2601–2625,2844–2865,2903–2916` — file boundary, report transfer and outcome. `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:67–75,240–246,260–268` — bounded evidence and why the report must leave before the container ends.

## Expected changes

- `packages/learn/src/host/practice/service/runner/check-run.ts`, `check-input.ts`, `check-output.ts`, `docker-engine.ts` (same `runner/` directory).
- `tests/host/practice/check-run.test.ts`.
- Budget: 5 files, up to 285 changed lines, at most 7 code files read in full.

## Acceptance criteria

- [ ] A harmless fixture reaches the pinned runner as the accepted relative files via the contract's `tar` stream; reject paths outside the allowed input shape. The result is streamed while the container is still alive, not copied from a stopped container or a mounted host directory.
- [ ] At the substituted Docker seam, verify exact bounds and overflow on output and report, no report and malformed report. OOM, timeout and stop remain decisive even with report bytes present.
- [ ] End-to-end test through the internal check path returns the normalised result from ticket 02 and preserves exact cleanup on bad input, interrupted collection or completion. No submission method, grade or attempt is created.

## Comments

- 2026-12-25 UTC — Decided by Dot: retain candidate `b3a53de3b2bf6f2f3eaabfaa8d9dac11de457a08`, 299 added lines in five approved files, without rewriting it or dropping useful tests. The 285-line forecast did not leave room for the remaining coverage; the candidate stays inside the hard limits. Frozen install and 12 focused tests passed. Full check reached 457 passing main tests but exited 1: branch coverage 546/563, below 100%, so the offline stand-helper stage did not run. [19](19-check-flow-coverage.md) covers the measured 17 branches only. Preserve all original criteria and keep 07 open; no merge or publication of code until the combined full check passes. Original logs remain in the ticket worktree under `.local/task-runs/dsh-learn-roadmap-56/ticket-07-{install,check,focused-final}-native.log`.
- 2026-12-25 UTC — Retain 19's exact test-only candidate `51ab4f7`: 466 main tests passed, coverage 560/563 (combined exit 1), separate offline helper stage 31/31 (exit 0). [Three remaining branches](19-check-flow-coverage.md#measured-remainder) are not reachable through the supported substituted driver. No weakened checks, integration or closure. Original acceptance remains unchanged.
- 2026-12-25 UTC — Resolved with `b3a53de`, the approved completion of [19](19-check-flow-coverage.md), and the reviewed corrections. Substituted runs verify the bounded transfer, report priority and exact cleanup, including a confirmed exit before a delayed stream drain and a known failed create. See [final check and reviews](../map.md#group-4-verification-and-review).
