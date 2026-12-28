# 05: Diagnose memory after owned cleanup

**What to build:** A small, opt-in diagnostic a maintainer can run to repeat an owned lifecycle with synthetic data in one process and interpret post-cleanup memory without mistaking allocations or caches for a leak.

**Blocked by:** [01 — Pin the comparable baseline](01-pin-test-cost-baseline.md), so the baseline is captured before diagnostic load or any tooling change.

**Status:** resolved

**Designs:** No screen group, state IDs, board paths or board details ([spec](../spec.md#prd-and-screen-traceability), lines 65–70).

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 26–28, 38–39 and 44–54 (opt-in diagnosis and cleanup evidence).
- [Course write queue](../../../packages/learn/src/host/storage/course-write-queue.ts), lines 1–56, is the first candidate: synthetic work through `within`/`trackRead` and explicit drain through `dispose` need no product runtime. Prefer another existing owned cleanup seam only if the baseline points to it; name the chosen path and why before executing.
- [What to test](../../../AGENTS.md#what-to-test), lines 68–76; [diagnostic data boundary](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics), lines 31–40; [current default commands](../../../package.json), lines 18–27.

## Expected changes and verification seam

- Add one developer entry point, `scripts/test-memory.ts`, invoked explicitly in the existing Node runtime with its own usage text. No default project registration or new dependency. The existing unused-file gate required the one opt-in root command recorded below. Ticket 07 documents its exact invocation.
- Exercise the command on the named owned path with synthetic callbacks and cleanup in one process. If diagnostics fail on valid input, the script is the owner; if retention is attributable to product code, report the actual owned file and the failed observable lifecycle contract to Dot. Do not make a speculative product edit in this ticket.

## Acceptance criteria

- [x] The explicit command runs one synthetic owned lifecycle and its cleanup, with fixed inputs, warm-up, bounded batches and a recorded collection policy. It never uses a stand, model, owner profile or learner data.
- [x] It identifies the workload, iterations and process scope, and separately samples heap used, external memory and resident set size at comparable post-cleanup points. It does not impose a heavy default test or a brittle memory threshold.
- [x] Run it on the selected flow and record the actual command, scope and outcome. Treat GC cycles, normal allocations, stabilized caches and RSS-only changes as possible explanations, not proof; take a synthetic local snapshot only if needed for attribution.
- [x] Report reproducible retention only with a named owned path and concrete retention or missed-release witness. If no leak is confirmed, report the run's limits. A confirmed case goes to Dot as an actual narrow repair and verification blocker, per the map, rather than a guessed fix or arbitrary quota.

## Comments

- 2026-12-27 — After the resolved [baseline](01-pin-test-cost-baseline.md#comments), selected [CourseWriteQueue](../../../packages/learn/src/host/storage/course-write-queue.ts#L1) at base `81c313fe4775bf46f28878a04b4dc49819691e9b`: `within`, `trackRead` and `dispose` exercise owned asynchronous cleanup without a store or product runtime. Node `v24.22.3`, Linux, one process, fixed course ID and synthetic promises only. Run from the checkout with `node --expose-gc scripts/test-memory.ts`; `node scripts/test-memory.ts --help` explains the workload without running it. The exact invocation for this receipt was:

  ```bash
  /usr/bin/flock -x /home/harness/workspaces/dsh-learn/.agents/worktrees/task-dsh-learn-roadmap-87/.local/task-runs/dsh-learn-roadmap-87/group2.check.lock \
    env -u CI -u NODE_OPTIONS -u VITEST_MIN_WORKERS VITEST_MAX_WORKERS=2 NO_COLOR=1 FORCE_COLOR=0 \
    node --expose-gc scripts/test-memory.ts
  ```

  One warm-up batch (its post-cleanup sample is the baseline), then five identical batches, 128 queue lifecycles per batch. For each fresh queue, start a read and a write, settle one, then verify `dispose` does not finish in the next event-loop turn with the other still pending. Release the held promise and await drain and both successful results. Alternate the held operation so each type has its own check. After a batch, leave the last queue scope, wait one event-loop turn, then request one synchronous GC and sample once. No alternative collection policy or extra measured invocation was used.

  | Post-cleanup point | Heap used (bytes) | External (bytes) | RSS (bytes) | Write holds drained | Read holds drained |
  | --- | ---: | ---: | ---: | ---: | ---: |
  | Warm-up baseline | 8,414,176 | 8,291,002 | 73,687,040 | 64 | 64 |
  | Batch 1 | 8,416,392 | 8,291,006 | 73,687,040 | 64 | 64 |
  | Batch 2 | 8,416,552 | 8,291,006 | 73,687,040 | 64 | 64 |
  | Batch 3 | 8,439,280 | 8,291,006 | 73,949,184 | 64 | 64 |
  | Batch 4 | 8,452,136 | 8,291,006 | 74,080,256 | 64 | 64 |
  | Batch 5 | 8,459,520 | 8,291,006 | 74,080,256 | 64 | 64 |

  **No leak confirmed; attribution is inconclusive.** The command exited `0` with no stderr and no premature drain in 768 lifecycles. Heap used rose 45,344 bytes from the warm-up sample, external rose by 4 and then stayed flat, and RSS rose 393,216 bytes and was unchanged in the last two samples. Process-wide counters do not identify a retaining reference. Normal allocation, GC scheduling, caches or allocator behavior can affect these readings; none was attributed here. A single short synthetic run with fresh queue instances does not rule out retention within a long-lived queue or other workloads. It does not profile native storage, product lifecycle, or request cancellation. No snapshot, repair ticket or product edit followed.

  Knip 5.88.1 reported the standalone file as unused (exit `1`); the root [manifest](../../../package.json#L22) adds only the real opt-in alias `pnpm run test:memory`. The first aggregate check still stopped at Knip: its Node argument parser treated `--expose-gc` as an option taking the script path as its value. The alias explicitly disables watch mode with `--no-watch`, so the path is parsed as an entry and the command runs once. No routine command calls it. The direct invocation above remains the diagnostic receipt; the alias avoids config ignores and changes no dependency or lockfile. Context7 returned a quota error; Node's versioned docs and installed types were used for the API, and the Knip finding was checked against the installed gate.

  ### Rule-by-rule self-check

  | Rule | Code or receipt | Test or result |
  | --- | --- | --- |
  | Ticket blocker; spec lines 38 and 44: choose a baseline-approved owned lifecycle, no new product seam | [Resolved baseline](01-pin-test-cost-baseline.md#comments); [`runLifecycle`](../../../scripts/test-memory.ts#L16) calls only the linked queue | Frozen install and local CodeGraph initialization both exit `0`; the direct command exercises real queue disposal |
  | Spec lines 26 and 38, criterion 1: bounded synthetic inputs in one process, warm-up, cleanup and consistent collection | [`measure`](../../../scripts/test-memory.ts#L39) completes each batch, yields and requests GC before sampling | One run, exactly one warm-up and five measured batches; 128 lifecycles and one sample at each point |
  | Spec line 28 and line 52: independently observe owned cleanup, not bytes | [`runLifecycle`](../../../scripts/test-memory.ts#L16) holds just one operation at disposal and refuses premature completion | Both held-write and held-read variants observed; six separate witnesses of 64 successful drains of each kind |
  | Spec lines 27–28 and 38–39, criteria 2–4: separate readings, no memory threshold, no unsupported attribution or snapshots | [`measure`](../../../scripts/test-memory.ts#L39) reports byte counts; outcome and limits above | Six post-cleanup samples in `05-memory.stdout`; no missed drain or retaining reference, so no confirmed leak or repair |
  | Ticket expected changes and spec line 39: opt-in developer usage, ordinary check scripts and floors unchanged | [CLI guards](../../../scripts/test-memory.ts#L58); one [optional alias](../../../package.json#L22) required by Knip | Direct help before entry existed: exit `1`; after implementation direct and optional-alias help: `0`, missing GC and unknown argument: `2`, without sampling. Focused Knip with the final alias: exit `0` |
  | [What to test](../../../AGENTS.md#what-to-test), [diagnostic data boundary](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics), spec lines 44 and 52–54, 65–70: owned behavior, no private input/product/stand use | [CLI](../../../scripts/test-memory.ts) takes no data input and imports the isolated queue, not its Host composition | Only usage text, fixed synthetic drain counts and process metrics; invalid arguments are not echoed. No vendor test, profile, learner data, snapshot, screen, model or operational stand check |

  Evidence is local to the ticket worktree under `.local/task-runs/dsh-learn-roadmap-87/`: `05-memory.*`, `05-help-red.*`, `05-help.*`, `05-missing-gc.*`, `05-bad-args.*`, `05-alias-help.*`, `05-knip-*`, `05-style*`, `05-format.*`, `05-install.*`, `05-codegraph.*`, and `05-check*`, with separate stdout, stderr and exit receipts.

- 2026-12-27 — The first `pnpm run check` (same shared lock and environment, substituting `pnpm run check` for the diagnostic) exited `1` at Knip after typecheck and ESLint passed. The required rerun after correcting the alias exited `0`: 2,252 Node/client tests passed, 3 skipped, and 121 offline helpers passed. The earlier focused ESLint failures were corrected; the last fix added braces to the GC callback without changing what it calls, and no memory rerun was performed. No package contents changed. Ticket remains ready for review.

- 2026-12-28 — Standards rechecked and closed the fixed-budget naming minor. The paired-loop judgment was left unchanged because the fixed budget is even and changing it would add no behavior to this diagnostic. Spec accepted the synthetic cleanup witness and limits. Diagnostic settings, samples and result were not rerun or changed. The required final integrated gate passed as recorded in [03](03-expose-feature-record-shapes.md#comments). Resolved with no confirmed project-owned leak, no repair ticket and no default profiling.
