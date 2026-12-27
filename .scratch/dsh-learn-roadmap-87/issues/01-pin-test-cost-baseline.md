# 01: Pin the comparable baseline

**What to build:** A compact receipt that a maintainer can use to repeat the focused and routine cost measurements after changes, with the old code still unchanged.

**Blocked by:** None (can start immediately).

**Status:** resolved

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

- [x] Before any measured source changes, pin the actual revision, toolchain and lockfile, workload, project and coverage selection, worker settings, cache conditions and memory measurement scope. Record the exact commands and success/exit expectations for repeating the comparison.
- [x] Capture elapsed time, peak memory with its process/worker scope, and actual exit results for the generation group, the routine suite and only the other groups whose costs could drive a change. Record what a measurement cannot see; do not report controller-only RSS as suite peak.
- [x] Use one baseline routine run by default and declare the same small sample budget for each focused group on both revisions. Allow at most one confirmatory routine pair if variation, a failure or a relevant base change could change the decision. Reuse comparable gate output and do not spend the budget on archive, vendor, stand or model checks.
- [x] Identify the old generation check and any other actionable cost lead with its owned file, distinguishing observed cost or failure from hypotheses. Keep failures and reruns separately and do not treat Task 71's timeouts as this baseline or as leak evidence.

## Comments

- 2026-12-27 — Baseline pinned before any source changes; integration and clean checkout both at `e23015322851ef8dac90aba678cdb2b65a2b25b7`. Linux x86_64, 8 affinity CPUs; Node `v24.22.3`, pnpm `11.9.0`, TypeScript `6.0.3`, Vitest `5.1.2`, Python sampler `3.14.4`. Lockfile SHA-256: `429f5a292585e3022b3248d634fdea6ae9e46b4ae040619919806984769a1429`. Fresh `pnpm install --frozen-lockfile` and worktree CodeGraph initialization both exited `0` before measurement. The Vite cache directories and coverage output were absent at `check` start and present for the focused run after it. OS caches were neither cleared nor measured.

  For a future comparison, start at the clean checkout of each pinned revision and use the [project tool PATH](../../../AGENTS.md#project-context). Match the toolchain and worker settings, run `pnpm install --frozen-lockfile`, and verify `node_modules/.vite`, `node_modules/.vite-temp` and `coverage` are absent before `check`. Run the focus after `check` without clearing those caches. Do not clear OS caches.

  Set `BASELINE_EVIDENCE` to the absolute path of the retained baseline evidence directory named below (or a preserved copy). The sampler is ignored and not in a fresh checkout. Copy its unchanged `sample.py` into a fresh, empty Task-local directory for each revision and attempt. It writes beside the copy and creates `*.samples.jsonl`, `*.log` and `*.receipt.json` exclusively. Keep the modes below: `check` also selects phase tracking. Never run from the retained evidence directory or reuse a partial attempt's directory.

  ```bash
  set -eu
  test -r "${BASELINE_EVIDENCE:?set the retained baseline evidence directory}/sample.py"
  task_dir=.local/task-runs/dsh-learn-roadmap-87
  revision=$(git rev-parse HEAD)
  mkdir -p "$task_dir"
  run=$(mktemp -d "$task_dir/$revision.XXXXXX")
  cp "$BASELINE_EVIDENCE/sample.py" "$run/sample.py"
  cmp "$BASELINE_EVIDENCE/sample.py" "$run/sample.py"
  ```

  Run the following in order in the same shell, inspecting the preflight before each measured command. Each `observe*` call takes no child command, exits `0`, and records three roughly 1 s windows over 3 s. Use `observe` for an initial look, `observe-start` right before `check` and `observe-focused` before focus. Look for an otherwise quiet window; if quiet is unconfirmed, record the departure and do not infer savings from the affected timing. Keep failed attempts and any justified reruns separately.

  ```bash
  python3 "$run/sample.py" observe
  python3 "$run/sample.py" observe-start
  python3 "$run/sample.py" check env -u CI -u NODE_OPTIONS -u VITEST_MIN_WORKERS VITEST_MAX_WORKERS=2 NO_COLOR=1 FORCE_COLOR=0 pnpm run check
  python3 "$run/sample.py" observe-focused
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

  A quiet window was not confirmed. `check` launched immediately after the noisier `observe-start` preflight, not after the earlier, relatively quieter `observe`. The gate's RSS peak was in the pre-test pipeline phase, which also overlapped unidentified load. `overlap-summary.jsonl` reports host CPU and anonymous visible process CPU deltas outside the measured tree in roughly 1 s windows:

  | Observation or phase | Outside-tree core equivalents | Host CPU busy | Windows with outside-tree total ≥2 cores | Windows with any outside-tree process ≥0.5 core |
  | --- | ---: | ---: | ---: | ---: |
  | `observe` (earlier) | 1.25–2.00 | 15.8–27.2% | 1/3 | 3/3 |
  | `observe-start` (immediately before `check`) | 3.89–6.24 | 48.8–77.8% | 3/3 | 3/3 |
  | `check` pipeline (phase containing gate RSS peak) | 0.01–3.98 | 15.8–65.6% | 3/98 | 12/98 |
  | `check` routine (Node/client) | 0.03–1.31 | 12.1–54.8% | 0/84 | 20/84 |
  | `check` offline helpers | 0.04–0.29 | 25.4–36.8% | 0/3 | 0/3 |
  | `observe-focused` (before focus) | 0.16–1.49 | 12.1–33.7% | 0/3 | 1/3 |
  | `focused` generation | 0.04–0.74 | 22.6–33.5% | 0/3 | 1/3 |

  The overlap does not identify who or what was running, show that it was another build, or quantify its effect on timing or RSS. Short-lived or hidden activity and memory/I/O contention are not established. These are observations under load, not proof of attributable performance, a leak, or isolated compiler time. No rerun was performed and defaults were not changed.

  Cost leads: [the generation tooling test](../../../tests/tooling/storage-generation.test.ts#L33) builds a TypeScript program for strict parser shape collection. The shape case wall time was 1.533 s of the focused file's 1.538 s and 4.694 s of 4.701 s in the routine gate. These are case and file times, not isolated compiler time; the three distinct witnesses stand. The routine gate also flagged [RPC generator tooling](../../../tests/tooling/rpc-generator.test.ts) at 31.867 s and its [separate pack fixture](../../../tests/tooling/rpc-fixture-package.test.ts) at 9.147 s (file durations, not isolated peaks). Reconcile setup before proposing changes; [Task 71](../../dsh-learn-roadmap-71/checklist.md#test-value-inventory) records different growth, mutation, failure and archive obligations, so no additional group was isolated and no duplicate is inferred. Task 71's historical timeout is neither this baseline nor evidence of a leak. Evidence: `.local/task-runs/dsh-learn-roadmap-87/` (`environment.receipt`, `focused.environment.receipt`, `setup.receipt`, separately sanitized `check.log`, `focused.log`, `*.receipt.json`, `*.samples.jsonl`, `overlap-summary.jsonl`, `sample.py`).

  ### Rule-by-rule self-check

  | Rule | Code or receipt | Test or result |
  | --- | --- | --- |
  | Spec line 25, line 37 and criterion 1: pin revisions, toolchain, lockfile, workload, coverage, workers and cache conditions | Baseline pin, fresh per-revision sampler directory and exact commands above; [root scripts](../../../package.json#L13), [Vitest settings](../../../vitest.config.ts#L4) | `environment.receipt` and `focused.environment.receipt` match the recipe; sampler modes and exclusive output paths checked against `sample.py`; configured selections and floors unchanged |
  | Spec line 37, line 51 and criterion 2: report duration, memory scope, exit and counts; do not lower coverage or concurrency to claim savings | Measurement table and worker-aware sampler; anonymous preflight and phase overlap above | `check` and `focused` receipts and `overlap-summary.jsonl` agree with the recorded values; quiet not confirmed, no attributable saving claimed |
  | Spec line 37, line 54 and criterion 3: finite sample budget and reuse the offline gate | One aggregate and one focused receipt; aggregate has no matching generation-only process peak | `check` exit `0` including the offline project; no separate aggregate `test` or confirmatory pair |
  | Spec line 34, lines 48–49: keep independent live inventory, live shape and append-only history witnesses | [Generation tooling test](../../../tests/tooling/storage-generation.test.ts#L61) unchanged | `requires a new generation for a change to the live storage inventory`, `requires a new generation when a strict persisted record shape changes`, `keeps published generation entries append-only`: all pass |
  | Spec line 35 and line 50: preserve the historical fence and storage witnesses; cutover evidence belongs to later implementation | Generation/digest source untouched; [storage integration](../../../tests/integration/storage-generation.test.ts) unchanged | Eight existing storage integration cases pass inside `check`; no separate SQLite run or production change |
  | Spec line 36, line 51 and criterion 4: reuse Task 71 inventory, record owned leads, preserve distinct cases | Cost leads above; three generation cases retained, none merged, replaced or removed at the pin | `check` reports file timings; historical timeout and possible RPC setup overlap are not current failures or proof of duplication |
  | Spec line 52 and [What to test](../../../AGENTS.md#what-to-test): no vendor probes or unowned experiments; don't infer a leak | Generation cost sample names its owned test; opt-in diagnostic is outside this baseline ticket | Both existing seams pass; no extra compiler trial, vendor replay or application RED/GREEN warranted for this evidence-only change |
  | Spec lines 65–70 and line 54: no screen, product, or stand operation | Ticket comments only; existing offline helper project reused | No screen verification or running product/browser/model stand |
  | Review correction: validate the documentation without running a new measurement | Comments only; compare the recipe, measurement values and overlap with the unchanged sampler and retained receipts | Passed: 17 local link targets including 11 anchors, both shell blocks (`bash -n` only), receipt consistency, and `git diff --check`; group gate remains an integration check |

- 2026-12-27 — Group 1 review from `e23015322851ef8dac90aba678cdb2b65a2b25b7`: Standards reported one major (replay directory) and one minor (document verification); Spec reported one major (overlap disclosure) and one minor (sampler/preflight replay). Both original reviewers rechecked only their findings in `0a4ad40ba5972f90eeb233bde5c34651957391ce` and closed all findings. Quiet comparability remains unconfirmed; correction did not rerun or replace the baseline.
- 2026-12-27 — Required integration `pnpm run check` on `0a4ad40ba5972f90eeb233bde5c34651957391ce` with `VITEST_MAX_WORKERS=2`: exit `0`; 2,252 Node/client tests passed, 3 skipped, 121 offline helpers passed. Logs and exit status: `.local/task-runs/dsh-learn-roadmap-87/group1-required.HQ8M0C/`. This was a workflow gate, not a second timing or memory sample. Resolved ticket 01; only tracker Markdown changed. No shared DSL-14/88 files, stand or model touched; group 2 not started.
