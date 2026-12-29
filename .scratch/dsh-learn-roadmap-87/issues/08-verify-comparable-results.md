# 08: Verify the integrated result

**What to build:** A compact, reproducible before/after result on the final integrated code, with the generation, test-value and memory outcomes and actual required gate results.

**Blocked by:** [06 — Switch the generation gate to live contracts](06-switch-live-generation-gate.md) and [07 — Document the durable testing rule](07-document-testing-and-memory-guidance.md). If 05 confirms a leak, add the actual repair ticket as a direct blocker before starting; no placeholder or repair is required without attribution.

**Status:** resolved

**Designs:** No screen group, state IDs, board paths or board details ([spec](../spec.md#prd-and-screen-traceability), lines 65–70).

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 25–30, 34–40, 48–54 and 72–76. Read the compact receipts for 01, 04–07 and any confirmed repair.
- [Root scripts](../../../package.json), lines 8–27; [Vitest selection and floors](../../../vitest.config.ts), lines 4–14 and 33–39; [required gates](../../../WORKFLOW.md#required-checks), lines 153–155; [serial merge and current CI rule](../../../WORKFLOW.md#pull-request-and-merge), lines 186–197; [local check procedure](https://github.com/swimmwatch/dsh-learn/blob/779709de9d49b71c31171606154ed9b720e22c66/docs/agents/task-runs.md#checks-while-ci-is-off), lines 69–93.

## Expected changes and verification seam

- Update this ticket's Comments with code/base SHAs, matched commands and metrics, independent witnesses, outcomes and actual gate receipts. Keep full sanitized output in the ignored local evidence directory. No source or check changes in this ticket.
- Compare the existing focused and routine commands on the final integrated code with 01 on the same measurement scope. If intervening work changes measured inputs, record the confounder and repeat only the affected matched comparison on the reconciled base. Keep any later required PR/merge checks at the workflow step where they apply; do not duplicate identical successful work just to attach another record.

## Acceptance criteria

- [x] Record matched elapsed time, peak memory scope, exit status and changed/retained case counts for the generation group, other changed cost groups and routine suite. Keep the declared budget and report failures, missing comparison data, worker or cache differences and uncertain findings without inferring improvements from them.
- [x] Show that the routine generation check no longer builds the full program, while canonical drift, inventory and append-only history are still enforced. Preserve DSL-14's append if it has landed, and the final guidance from both DSL-87 and DSL-88 without rewriting either Task's evidence.
- [x] Carry forward 05's bounded synthetic diagnostic result and the limits of attribution. If an actual repair affects that flow, add the focused cleanup proof and matching post-fix observation, not an extra broad profiling run. No stand, browser or model check.
- [x] Record actual required local gates on the final integrated code, with unchanged floors, skips and timeouts. Reuse matching results and run the applicable local PR/merge checks when that step is reached. The offline stand-helper project may run only as part of the existing offline verification, not against a product stand.

## Comments

- 2026-12-28 — Compared the [01 baseline](01-pin-test-cost-baseline.md#comments) `e23015322851ef8dac90aba678cdb2b65a2b25b7` with clean integrated code `7a7b31471b8015e247bcc2fad00fc10952733973` (pinned `origin/main`: `bb0b42191fd10191d8ac6c5db49563fc12194e18`, verified ancestor). Same Linux x86_64 worker, eight affinity CPUs, Node `v24.22.3`, pnpm `11.9.0`, TypeScript `6.0.3`, Vitest `5.1.2`, Python `3.14.4`, and lockfile SHA-256 `429f5a292585e3022b3248d634fdea6ae9e46b4ae040619919806984769a1429`. Frozen install and local CodeGraph initialization both exited `0`. As in 01, `.vite` and `.vite-temp` under `node_modules` and `coverage` were absent before `check` and present before focus; root `lib` was absent at both points. No OS cache clearing or measurement.

  Followed 01's [sampler and preflight recipe](01-pin-test-cost-baseline.md#comments): copied its retained `sample.py` into a fresh ignored directory, verified byte identity with `cmp`, and used the same `observe`, `observe-start` and `observe-focused` modes. On the final pin, acquired the Task's `group4.check.lock` before sampling, outside command timing, with one aggregate followed by one focused run. No confirmatory pair, separate routine or offline suite, or extra profile. From the checkout root with `run=.local/task-runs/dsh-learn-roadmap-87`, the exact measured invocations were:

  ```bash
  export PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH
  python3 "$run/sample.py" check env -u CI -u NODE_OPTIONS -u VITEST_MIN_WORKERS VITEST_MAX_WORKERS=2 NO_COLOR=1 FORCE_COLOR=0 pnpm run check
  python3 "$run/sample.py" focused env -u CI -u NODE_OPTIONS -u VITEST_MIN_WORKERS VITEST_MAX_WORKERS=2 NO_COLOR=1 FORCE_COLOR=0 pnpm exec vitest run --project node tests/tooling/storage-generation.test.ts
  ```

  | Scope | Elapsed, baseline → final (s) | Peak summed RSS, baseline → final (KiB; processes at peak) | Actual results, baseline → final |
  | --- | ---: | --- | --- |
  | Aggregate `check` | 186.972 → 180.161 | 3,083,152 (5) → 3,207,104 (5) | Exit `0` → `0`; both peaks before Vitest |
  | Pipeline before Node/client | 98.650 → 99.183 | 3,083,152 (5) → 3,207,104 (5) | Passed in both via the `&&` chain |
  | Routine Node/client with V8 coverage | 84.693 → 77.743 | 2,028,820 (12) → 2,113,440 (13) | Passed in both via `check`; 121 files, 2,252 → 2,263 passed, 3 skipped on each pin |
  | Offline `stand` helpers without coverage | 3.629 → 3.235 | 749,072 (9) → 775,680 (10) | Passed in both via `check`; 9 files, 121 passed on each pin |
  | Focused generation, Node only, no coverage | 3.024 → 1.578 | 732,468 (4) → 471,576 (4) | Exit `0` → `0`; 1 file, 3 → 14 passed |

  `check` started at 00:56:56 UTC and focus at 00:59:59 UTC. The final gate passed both TypeScript projects and their type-coverage floors (99.79% / 100% achieved), ESLint with zero warnings, Knip, configured Markdown lint, formatting, build, Node/client coverage and the offline helper project. There is no separate shell-syntax script at this pin. V8 achieved `99.72/100/98.92/99.83%` on both revisions, above unchanged statement/branch/function/line floors `87.5/100/70/85.71%`. Selection, skips, timeouts and worker defaults were not changed. The `check` receipt is the offline integrated gate on the measured code, not the later local PR/merge gate.

  Scope: every 100 ms the same Linux sampler sums RSS from the launched command and all visible descendants, including forked test workers; threads share process RSS. `check` phase boundaries follow pnpm command lines, and phase peaks include the parent. Shared pages may count more than once; short spikes and detached, exited or unreadable processes can be missed. Kernel and OS cache memory are not included. This is neither controller-only nor unique memory.

  **Interference:** visible CPU outside the tree was low at final `observe` (0.08–0.32 core equivalents) and `observe-start` (0.02–0.03), versus 3.89–6.24 at baseline `observe-start`. Anonymous overlap rose during the final run: outside-tree CPU reached at least 2 cores in 1/98 pipeline, 5/77 routine and 3/4 offline windows (baseline 3/98, 0/84 and 0/3). Final `observe-focused` was 1.27–2.03 cores (baseline 0.16–1.49); the one final focus window was 2.20 cores and 44.4% host CPU busy (baseline 0.04–0.74 cores in three windows). Neither the identity nor the effect of this load is known; hidden activity and memory/I/O contention were not established. The final focus was observed to finish sooner at lower sampled RSS, while aggregate and routine RSS were higher; none is an isolated comparison, a causal estimate or a basis to change defaults.

  **Case disposition:** in the focused generation group, 2 cases retained their checks, 1 live shape case replaced compiler collection at the same seam and kept its obligation, and 11 regression cases were added; no merges or removals. The 8 storage-generation integration cases remained unchanged and passed within `check`. The routine delta of 11 passes is exactly the tooling additions. As [04](04-reduce-measured-test-work.md#comments) records, the RPC generator and RPC fixture pack kept 7 and 1 cases respectively (0 merged, replaced or removed). Their routine log file durations were 31.867 → 27.876 s and 9.147 → 7.637 s; no per-file peak or isolated timing was collected and no saving is attributed. No other test group changed.

  **Memory diagnosis:** reused [05's single synthetic queue run](05-add-opt-in-memory-diagnostic.md#comments): exit `0`, 768 lifecycles in one process (one warm-up, five measured batches of 128, post-cleanup sampling after one event-loop turn and explicit GC). No premature drain; warm-up to last sample: heap used +45,344 bytes, external +4 bytes, RSS +393,216 bytes. No leak was confirmed: no retaining reference or missed release was shown, and short runs on fresh queues do not cover long-lived queues, native storage, product lifecycle or request cancellation. No repair, snapshot, or diagnostic rerun.

  Evidence is in this ticket worktree under `.local/task-runs/dsh-learn-roadmap-87/`: unchanged `sample.py`, `setup.receipt`, `environment.receipt`, `focused.environment.receipt`, `check.receipt.json`, `focused.receipt.json`, sanitized `check.log` and `focused.log` (each with stderr combined), raw `*.samples.jsonl` and `overlap-summary.jsonl`. The two receipt argument arrays match 01 exactly.

### Rule-by-rule self-check

| Rule | Code or receipt | Test or reviewed result |
| --- | --- | --- |
| Spec lines 25, 37, 51 and criterion 1: match run inputs, workers, caches, coverage and budget | [01 recipe](01-pin-test-cost-baseline.md#comments), [root scripts](../../../package.json#L13), [Vitest settings](../../../vitest.config.ts#L4), setup/environment receipts | One aggregate and one focus on each pin; declared differences are the integrated work, the extra witnesses and observed load, not changed settings |
| Spec lines 37, 51 and criterion 1: report peak and elapsed with worker scope, exits and limitations | Sampler and receipts above | Both exit `0`; peaks include visible workers, and anonymous overlap and single-run limits preclude attribution |
| Spec lines 23–24, 36, 44 and 51: keep independent behavior and safety witnesses; no vendor or duplicate runs | [04 disposition](04-reduce-measured-test-work.md#comments) and case counts above | The 8 RPC cases and their named survivors pass in the aggregate; no new RPC focus or pruning |
| Spec lines 17–19, 34, 48 and criterion 2: deterministic live shapes from canonical parsers and preservation, not a full compiler program | [Discovery and runtime projection](../../../tests/tooling/storage-generation.test.ts#L57) import sorted feature modules and use their parser schemas and `setAsideV2`; no compiler import | `requires a new generation when a strict persisted record shape changes`, matching-export rejection, canonical field change, removed parser, and added nested contract tests pass |
| Spec lines 19–21, 34–35, 49 and criterion 2: independently reject inventory drift and history edits/removals, retain exact published digests | [Inventory and history guards](../../../tests/tooling/storage-generation.test.ts#L126) and [06's same-pin equivalence receipt](06-switch-live-generation-gate.md#cutover-at-the-unchanged-pin) | Inventory and append-only witnesses pass, including changed live record version and archived row/digest mutations; 06 retained the 18 published digest/seal values and matched the preservation input without relabeling historical evidence |
| Spec lines 22, 35, 50: storage, parser and lifecycle checks remain independent of digest coverage | [Storage integration](../../../tests/integration/storage-generation.test.ts) and [06's named survivors](06-switch-live-generation-gate.md#rule-by-rule-self-check) | Eight storage generation cases pass in `check`; the existing parser, translation, preservation and locked deletion/recovery witnesses are unchanged, without another isolated storage run |
| Spec lines 26–28, 38, 52 and criterion 3: reuse bounded synthetic result; fix only confirmed owned retention | [05 diagnostic receipt](05-add-opt-in-memory-diagnostic.md#comments) | Successful cleanup with inconclusive memory attribution; no repair blocker, snapshot, extra profiling, or release claim beyond that workload |
| Spec lines 29–30, 39–40, 74–75 and criterion 2: preserve both Tasks' guidance and any actual DSL-14 append | [07 guidance receipt](07-document-testing-and-memory-guidance.md#comments), [README](../../../README.md#memory-diagnosis), [generation history](../../../packages/learn/src/host/storage/generation-history.ts#L3) | Generation remains 8 at the verified main/integration pins; DSL-14's append is not present, and [06's append procedure](06-switch-live-generation-gate.md#dsl-14-append-procedure) is retained. The pin comparison leaves JSDoc linting, fixtures and checklist item 18 untouched; no later DSL-88 changes claimed. Fresh-base reconciliation is the serial merge step |
| Spec lines 39, 54, 65–70 and criterion 4: unchanged checks with no product, screen, browser or model operation | Aggregate gate and [required checks](../../../WORKFLOW.md#required-checks) | Existing offline helpers ran only inside `check`; no product stand. Only these Comments change; no product RED/GREEN warranted |
| Spec lines 72–76 and criterion 4: reuse results where applicable; keep later workflow checks with their owner | [Serial merge and CI-off rules](../../../WORKFLOW.md#pull-request-and-merge), [local PR procedure](https://github.com/swimmwatch/dsh-learn/blob/779709de9d49b71c31171606154ed9b720e22c66/docs/agents/task-runs.md#checks-while-ci-is-off) | Linux gate measured once. macOS and Windows not run. Package, PR policy, fresh-base and merge checks remain with the Task coordinator at that step; no PR operation or new review started here |

- 2026-12-28 — Resolved with the observed comparison above. The evidence receipt was integrated without a code or gate change. The measured `check` is the group check; no additional group suite or measurement is needed. The workflow's whole-Task final review and applicable PR checks follow separately.
- 2026-12-28 UTC — The final review added a bounded parser/schema provenance witness ([06](06-switch-live-generation-gate.md#rule-by-rule-self-check)). The measurement, case counts and aggregate receipt above remain for exactly `7a7b31471b8015e247bcc2fad00fc10952733973`, not the later correction. No measurement was repeated just to update the metrics. Focused correction evidence is separate; the required integrated PR checks still apply.
