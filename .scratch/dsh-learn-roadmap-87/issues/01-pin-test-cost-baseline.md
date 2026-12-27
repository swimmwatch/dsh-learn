# 01: Pin the comparable baseline

**What to build:** A compact receipt that a maintainer can use to repeat the focused and routine cost measurements after changes, with the old code still unchanged.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Designs:** No screen group, state IDs, board paths or board details ([spec](../spec.md#prd-and-screen-traceability), lines 65–70).

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 25, 34–37 and 48–54 (comparable cost and gates).
- [Task 71 inventory](../../dsh-learn-roadmap-71/checklist.md#test-value-inventory), lines 2809–2824, 3061–3063 and 3155–3166 (existing paths and cost leads); no survey replay.
- [Root scripts](../../../package.json), lines 8–27; [Vitest selection and floors](../../../vitest.config.ts), lines 4–14 and 33–39; [generation tooling test](../../../tests/tooling/storage-generation.test.ts), lines 16–59 and 61–110.
- [What to test](../../../AGENTS.md#what-to-test), lines 68–76.

## Expected changes and verification seam

- Update this ticket's Comments with the baseline pin, commands, finite run budget, actual results and selected cost leads. No source, configuration or test changes. Keep raw sanitized command output and timings under the Task's ignored local evidence directory.
- Use the existing focused tooling test and aggregate offline commands, not a new benchmark harness. The generation test is the owned file that warrants change if its own compiler setup drives cost. For each further measured group identify the owned test/setup file and possible decision before measuring it.

## Acceptance criteria

- [ ] Before any measured source changes, pin the actual revision, toolchain and lockfile, workload, project and coverage selection, worker settings, cache conditions and memory measurement scope. Record the exact commands and success/exit expectations for repeating the comparison.
- [ ] Capture elapsed time, peak memory with its process/worker scope, and actual exit results for the generation group, the routine suite and only the other groups whose costs could drive a change. Record what a measurement cannot see; do not report controller-only RSS as suite peak.
- [ ] Use one baseline routine run by default and declare the same small sample budget for each focused group on both revisions. Allow at most one confirmatory routine pair if variation, a failure or a relevant base change could change the decision. Reuse comparable gate output and do not spend the budget on archive, vendor, stand or model checks.
- [ ] Identify the old generation check and any other actionable cost lead with its owned file, distinguishing observed cost or failure from hypotheses. Keep failures and reruns separately and do not treat Task 71's timeouts as this baseline or as leak evidence.
