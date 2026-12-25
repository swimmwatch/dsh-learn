# 07: Return a bounded result from one harmless check

**What to build:** Carry one fixture through the same container lifecycle from request files to bounded report and a classified outcome. Use the existing substituted Docker boundary and the archived report seam, with no learner-facing route.

**Blocked by:** [02](02-runner-outcomes.md) for outcome classification; [06](06-container-lifecycle.md) for the restricted container.

**Status:** ready-for-agent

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
