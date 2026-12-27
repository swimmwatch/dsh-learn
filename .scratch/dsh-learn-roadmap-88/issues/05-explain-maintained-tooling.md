# 05: Explain maintained tooling and test helpers

**What to build:** Resolve actionable findings in first-party tooling, tests and fixtures without changing what the project checks, builds or accepts.

**Blocked by:** [01: Baseline the documentation policy](01-baseline-documentation-policy.md).

**Status:** ready-for-agent

**Screens, state IDs, boards:** None; see [spec traceability](../spec.md#prd-and-screen-traceability), lines 63–68.

## Inputs and edit boundary

- [Spec](../spec.md), D2–D5 and testing boundaries, lines 34–37 and 41–52; [What to test](../../../AGENTS.md#what-to-test), lines 68–76; [DSL-87 scope](../../dsh-learn-roadmap/issues/87-test-suite-efficiency.md#scope), lines 31–36; 01's exact tooling and fixture assignment.
- Starting source candidates and expected edits if found: [archive checks](../../../scripts/package-check/archive.ts), lines 94–148, and [owned expression rule](../../../eslint.expression-readability.js), lines 61–151. Other bounded assignments may come from maintained scripts, protocol-build source and test helpers; use the concrete paths and ranges from 01, not a bulk test rewrite.
- [Archive regressions](../../../tests/tooling/package-check.test.ts), lines 56–91 and 138–172, and [logical operand fixture](../../../tests/tooling/lint-config.test.ts), lines 10–37 and 100–149, are the existing seams for those examples. The latter is read/run only in this ticket: 06 owns its edits and edits to the ESLint configuration. Also leave the regression files reserved by 02–04 to their owners. Changes to package-check fixtures need a demonstrated regression gap. Record the outcome in this ticket. Planning budget: under 12 KB of documents, about 4–6 code inputs, 120–250 lines across at most 6 files.

## Acceptance criteria

- [ ] Assigned first-party findings are resolved or individually justified; generated fixtures, vendor source and excluded paths remain excluded.
- [ ] Preserve command inputs and outcomes, fixture meaning and gate decisions; retain independent expected literals. Add no extra compiler/program creation, benchmark or vendor check.
- [ ] Existing targeted tooling regressions cover any owned behaviour touched by a simplification; pure comment changes get no new tests.
- [ ] Report exact dispositions and coordinate any overlap with DSL-87 before changing a shared hunk. No test-value redesign, generation-check redesign, timeout/coverage change or profiling.
