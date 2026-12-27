# 01: Baseline the documentation policy

**What to build:** A reproducible inventory showing exactly what the proposed rule would report over the maintained tree, with a separate bounded assignment for each repair owner. The normal lint gate remains usable while the repairs are made.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, state IDs, boards:** None; see [spec traceability](../spec.md#prd-and-screen-traceability), lines 63–68.

## Inputs and edit boundary

- [Spec](../spec.md), D1–D4 and tooling fixture seam, lines 31–49; [Task preparation](../../dsh-learn-roadmap/issues/88-explain-complex-code.md#preparation), lines 74–88; [What to test](../../../AGENTS.md#what-to-test), lines 68–76.
- [ESLint configuration](../../../eslint.config.js), lines 126–174; [locked versions](../../../pnpm-lock.yaml), lines 68–73; [lint fixture seam](../../../tests/tooling/lint-config.test.ts), lines 10–30 and 685–695.
- Expected tracked edits: this ticket's evidence and [map assignments](../map.md#integration-and-size-boundaries). Only a reversible local candidate edit to the ESLint configuration is needed to measure it; do not commit an active rule, temporary exclusions or a second runner. Record exact options and the diagnostic ID for 06. Planning budget: under 15 KB of documents, 2 code inputs, about 80 lines across 2 tracked files; inventory discovers paths as data, not full source inputs.

## Acceptance criteria

- [ ] The candidate uses the existing plugin/runner and reports the specified public/internal boundary at 24 inclusive, without replacing the public-only rule, changing complexity 10, or offering an empty block fix.
- [ ] Record one bounded before-repair scan of the whole maintained authored lint scope with base, revision, pinned versions/options, command, status and all evaluated paths, including zero-finding paths. Keep generated and other existing exclusions unchanged.
- [ ] Record findings by path, symbol/range and rule; distinguish the new rule from old diagnostics while preserving both where they overlap. A nonzero finding scan is not a passing lint gate; an execution failure is not an inventory.
- [ ] Assign each finding path to one ticket with its size and relevant inputs, or escalate a wider slice before repairs; hand off the baseline and reproducible configuration without leaving an unready rule active.
