# 04: Reduce measured low-value test work

**What to build:** Simplify a measured cost center in the own suite where there is an actionable saving, with a precise independent survivor for each distinct behavior. If no candidate meets both conditions, document that result rather than pruning by quota.

**Blocked by:** [01 — Pin the comparable baseline](01-pin-test-cost-baseline.md).

**Status:** ready-for-agent

**Designs:** No screen group, state IDs, board paths or board details ([spec](../spec.md#prd-and-screen-traceability), lines 65–70).

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 23–25, 36–37 and 44–54; [Task 87 preparation](../../dsh-learn-roadmap/issues/87-test-suite-efficiency.md#preparation), lines 79–81 and 87–88.
- [Task 71 inventory](../../dsh-learn-roadmap-71/checklist.md#test-value-inventory), lines 2809–2824, 3061–3063, 3155–3170 and 3320–3325. Use only a later named inventory row for a measured candidate, not all archival inputs.
- [What to test](../../../AGENTS.md#what-to-test), lines 68–76; [test-value review](../../../docs/agents/refactoring.md#prune-low-value-tests), lines 82–85, as a method, not the milestone route.
- Initial candidates: [commit policy fixtures](../../../tests/tooling/commit-policy.test.ts), lines 7–34 and [owned configuration](../../../commitlint.config.js), lines 5–32; [RPC generator fixtures](../../../tests/tooling/rpc-generator.test.ts), lines 25–49 and 65–177; [fixture archive](../../../tests/tooling/rpc-fixture-package.test.ts), lines 34–68 and 71–137. [Root scripts](../../../package.json), lines 12–27 and [Vitest](../../../vitest.config.ts), lines 4–14 and 33–39, bound execution changes.

## Expected changes and verification seam

- Limit edits to the selected measured family and its existing shared test fixture. Initial candidates are `tests/tooling/commit-policy.test.ts` or `tests/tooling/rpc-generator.test.ts` and its `tests/tooling/rpc-fixture-package.test.ts` sibling only if independently warranted. Name the exact selected files before editing. Touch root test scripts or `vitest.config.ts` only if a separate controlled comparison supports the execution change; no changes to gate strength.
- Exclude generation tests and schema work, JSDoc fixtures or rules, and permanent guidance. Compare the selected tests through their actual CLI/fixture interfaces or narrower existing owned seam. If another independently beneficial group exceeds this slice, bring it to Dot with its own inputs and witnesses before adding edits.

## Acceptance criteria

- [ ] Reconcile the current authored suite against Task 71's inventory by ownership group and identify the measured hot group. Do not repeat the audit or reintroduce deleted vendor/root probes and duplicate product pack work.
- [ ] For each edited case, identify exact test/row, owned file and obligation, measured group cost, reason and surviving independent assertion or replacement. Preserve unique error, safety, lifecycle and recovery cases and ordinary real adapter paths; preserve uncertain cases.
- [ ] Show the focused comparable result and actual exit status, with counts of retained, merged, replaced and removed cases in the affected group. Change test setup or workers only on attributable evidence, isolating a worker change from other changes.
- [ ] Retain project selections, gates, coverage floors, timeout limits and existing skip conditions. If no additional change is justified, record the measured lead and limitation with no artificial reduction.
