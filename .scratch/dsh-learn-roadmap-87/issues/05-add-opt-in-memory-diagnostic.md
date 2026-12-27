# 05: Diagnose memory after owned cleanup

**What to build:** A small, opt-in diagnostic a maintainer can run to repeat an owned lifecycle with synthetic data in one process and interpret post-cleanup memory without mistaking allocations or caches for a leak.

**Blocked by:** [01 — Pin the comparable baseline](01-pin-test-cost-baseline.md), so the baseline is captured before diagnostic load or any tooling change.

**Status:** ready-for-agent

**Designs:** No screen group, state IDs, board paths or board details ([spec](../spec.md#prd-and-screen-traceability), lines 65–70).

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 26–28, 38–39 and 44–54 (opt-in diagnosis and cleanup evidence).
- [Course write queue](../../../packages/learn/src/host/storage/course-write-queue.ts), lines 1–56, is the first candidate: synthetic work through `within`/`trackRead` and explicit drain through `dispose` need no product runtime. Prefer another existing owned cleanup seam only if the baseline points to it; name the chosen path and why before executing.
- [What to test](../../../AGENTS.md#what-to-test), lines 68–76; [diagnostic data boundary](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics), lines 31–40; [current default commands](../../../package.json), lines 18–27.

## Expected changes and verification seam

- Add one developer entry point, planned as `scripts/test-memory.ts`, invoked explicitly in the existing Node runtime with its own usage text. No default project registration, new dependency or root script change is needed. Ticket 07 documents its exact invocation.
- Exercise the command on the named owned path with synthetic callbacks and cleanup in one process. If diagnostics fail on valid input, the script is the owner; if retention is attributable to product code, report the actual owned file and the failed observable lifecycle contract to Dot. Do not make a speculative product edit in this ticket.

## Acceptance criteria

- [ ] The explicit command runs one synthetic owned lifecycle and its cleanup, with fixed inputs, warm-up, bounded batches and a recorded collection policy. It never uses a stand, model, owner profile or learner data.
- [ ] It identifies the workload, iterations and process scope, and separately samples heap used, external memory and resident set size at comparable post-cleanup points. It does not impose a heavy default test or a brittle memory threshold.
- [ ] Run it on the selected flow and record the actual command, scope and outcome. Treat GC cycles, normal allocations, stabilized caches and RSS-only changes as possible explanations, not proof; take a synthetic local snapshot only if needed for attribution.
- [ ] Report reproducible retention only with a named owned path and concrete retention or missed-release witness. If no leak is confirmed, report the run's limits. A confirmed case goes to Dot as an actual narrow repair and verification blocker, per the map, rather than a guessed fix or arbitrary quota.
