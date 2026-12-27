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

## Comments

- 2026-12-27 — Baseline pinned before any source changes; integration and clean checkout both at `e23015322851ef8dac90aba678cdb2b65a2b25b7`. Linux x86_64, 8 affinity CPUs; Node `v24.22.3`, pnpm `11.9.0`, TypeScript `6.0.3`, Vitest `5.1.2`, Python sampler `3.14.4`. Lockfile SHA-256: `429f5a292585e3022b3248d634fdea6ae9e46b4ae040619919806984769a1429`. Fresh `pnpm install --frozen-lockfile` and worktree CodeGraph initialization both exited `0` before measurement. The Vite cache directories and coverage output were absent at `check` start and present for the focused run after it. OS caches were neither cleared nor measured.

  Run from the comparable clean checkout, with the same order and cache policy, using the local-only sampler in the evidence directory:

  ```bash
  export PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH
  run=.local/task-runs/dsh-learn-roadmap-87
  python3 "$run/sample.py" check env -u CI -u NODE_OPTIONS -u VITEST_MIN_WORKERS VITEST_MAX_WORKERS=2 NO_COLOR=1 FORCE_COLOR=0 pnpm run check
  python3 "$run/sample.py" focused env -u CI -u NODE_OPTIONS -u VITEST_MIN_WORKERS VITEST_MAX_WORKERS=2 NO_COLOR=1 FORCE_COLOR=0 pnpm exec vitest run --project node tests/tooling/storage-generation.test.ts
  ```

  The aggregate runs the existing Node/client selection with V8 coverage and unchanged statement/branch/function/line floors `87.5/100/70/85.71`, then the offline `stand` helper project without coverage. Focus: the three cases in the one Node file, without coverage. Expect exit `0` for each command; check stage success follows the `&&` chain. Use one routine and one focused sample per revision; reuse the offline gate stages. A confirmatory routine pair is not used here; at most one pair is reserved by the spec for decision-changing variation, failure or a relevant base change. No extra archive, vendor, stand or model check.

  | Scope | Wall time | Peak summed RSS (processes at peak) | Actual result |
  | --- | ---: | ---: | --- |
  | `pnpm run check` (started 23:08:32 UTC) | 186.972 s | 3,083,152 KiB (5) | Exit `0`; whole gate, peak before Vitest |
  | Node/client coverage phase in `check` | 84.693 s | 2,028,820 KiB (12) | Exit `0` via gate; 121 files, 2,252 passed, 3 skipped; coverage `99.72/100/98.92/99.83%`; Vitest 83.25 s |
  | Offline helper phase in `check` | 3.629 s | 749,072 KiB (9) | Exit `0` via gate; 9 files, 121 passed; Vitest 3.19 s |
  | Focused generation (started 23:12:05 UTC) | 3.024 s | 732,468 KiB (4) | Exit `0`; 1 file, 3 passed; Vitest 2.12 s |

  Scope: on Linux, sample the launched command and all currently visible descendants every 100 ms (monotonic scheduling) via `/proc/<pid>/stat`, using 4 KiB pages and summing process RSS at each tick. Phase wall time starts at the corresponding pnpm script-command line and ends at the next phase or exit; phase peaks still include the `check` parent. Forked workers are included and threads share their process's RSS. Shared pages can be counted more than once; sub-interval spikes, exited/detached/unreadable processes and kernel/OS cache memory are not measured. This is neither controller RSS nor unique memory.

  Overlap limit: ~1 s windows of host CPU counters and anonymous visible process CPU deltas outside the measured tree. The 3 s preflight immediately before `check` saw 3.89–6.24 outside-tree core equivalents and 48.8–77.8% host CPU busy. In the routine phase outside-tree activity reached 1.31 core equivalents, with an outside-tree process at ≥0.5 core in 20/84 windows; focus reached 0.74, in 1/3 such windows. Short-lived or hidden activity, workload ownership, memory/I/O contention and effect on timing are not established. These are repeatable commands but not a proven clean performance comparison; no rerun to improve the figures or change defaults.

  Cost leads: [the generation tooling test](../../../tests/tooling/storage-generation.test.ts#L33) builds a TypeScript program for strict parser shape collection. Its shape case took 1.533 s of the focused file's 1.538 s and 4.694 s of 4.701 s in the routine gate; the three distinct witnesses stand. The routine gate also flagged [RPC generator tooling](../../../tests/tooling/rpc-generator.test.ts) at 31.867 s and its [separate pack fixture](../../../tests/tooling/rpc-fixture-package.test.ts) at 9.147 s (file durations, not isolated peaks). Reconcile setup before proposing changes; [Task 71](../../dsh-learn-roadmap-71/checklist.md#test-value-inventory) records different growth, mutation, failure and archive obligations, so no additional group was isolated and no duplicate is inferred. Task 71's historical timeout is neither this baseline nor evidence of a leak. Evidence: `.local/task-runs/dsh-learn-roadmap-87/` (`environment.receipt`, `focused.environment.receipt`, `setup.receipt`, separately sanitized `check.log`, `focused.log`, `*.receipt.json`, `*.samples.jsonl`, `overlap-summary.jsonl`, `sample.py`).

  ### Rule-by-rule self-check

  | Rule | Code or receipt | Test or result |
  | --- | --- | --- |
  | Spec line 25, line 37 and criterion 1: pin revisions, toolchain, lockfile, workload, coverage, workers and cache conditions | Baseline pin and exact commands above; [root scripts](../../../package.json#L13), [Vitest settings](../../../vitest.config.ts#L4) | `environment.receipt` and `focused.environment.receipt`; both exit `0`, configured selections and floors unchanged |
  | Spec line 37, line 51 and criterion 2: report duration, memory scope, exit and counts; do not lower coverage or concurrency to claim savings | Measurement table and worker-aware sampler; overlap limit above | `check` and `focused` receipts; observed test counts are not a reduction target; no attributable saving claimed |
  | Spec line 37, line 54 and criterion 3: finite sample budget and reuse the offline gate | One aggregate and one focused receipt; aggregate has no matching generation-only process peak | `check` exit `0` including the offline project; no separate aggregate `test` or confirmatory pair |
  | Spec line 34, lines 48–49: keep independent live inventory, live shape and append-only history witnesses | [Generation tooling test](../../../tests/tooling/storage-generation.test.ts#L61) unchanged | `requires a new generation for a change to the live storage inventory`, `requires a new generation when a strict persisted record shape changes`, `keeps published generation entries append-only`: all pass |
  | Spec line 35 and line 50: preserve the historical fence and storage witnesses; cutover evidence belongs to later implementation | Generation/digest source untouched; [storage integration](../../../tests/integration/storage-generation.test.ts) unchanged | Eight existing storage integration cases pass inside `check`; no separate SQLite run or production change |
  | Spec line 36, line 51 and criterion 4: reuse Task 71 inventory, record owned leads, preserve distinct cases | Cost leads above; three generation cases retained, none merged, replaced or removed at the pin | `check` reports file timings; historical timeout and possible RPC setup overlap are not current failures or proof of duplication |
  | Spec line 52 and [What to test](../../../AGENTS.md#what-to-test): no vendor probes or unowned experiments; don't infer a leak | Generation cost sample names its owned test; opt-in diagnostic is outside this baseline ticket | Both existing seams pass; no extra compiler trial, vendor replay or application RED/GREEN warranted for this evidence-only change |
  | Spec lines 65–70 and line 54: no screen, product, or stand operation | Ticket comments only; existing offline helper project reused | No screen verification or running product/browser/model stand |
