# 04: Verify the procedure with a bounded synthetic record

**What to build:** A reviewer can reproduce the milestone procedure on a small pinned synthetic inventory and see both complete evidence and the gaps that prevent ticket selection, without running a milestone survey. Covers D7 and T3–T5; verifies AC 3–5 using ticket 03's record and procedure.

**Blocked by:** 03 — the exercise must use its completed procedure and record, not a parallel format.

**Status:** ready-for-agent

**Screens, state IDs and snapshots:** None; synthetic workflow evidence only.

## Inputs

- Specification: [D3–D7](../spec.md#L38-L42), [test seam and T3–T5](../spec.md#L44-L52), [AC 3–5](../spec.md#L60-L62). Task: [criteria and testing](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L56-L66) and [bounded fixture decision](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L92).
- Ticket 03's updated [Survey, Choose, Record and prompt](../../../docs/agents/refactoring.md) (baseline ranges [steps 2–3](../../../docs/agents/refactoring.md#L10-L11) and [record and text](../../../docs/agents/refactoring.md#L38-L52); read the delivered sections at the integrated revision). Agent guide: [What to test](../../../AGENTS.md#L68-L76).
- If a helper is justified, use the existing [tooling test project](../../../vitest.config.ts#L33-L39), [single-ownership fixture](../../../tests/tooling/roadmap.test.ts#L61-L105) and [temporary path fixture](../../../tests/tooling/source-folders.test.ts#L45-L89) as seam references, not as evidence that the new procedure works.

## Expected changes and evidence

- New `docs/agents/refactoring-survey-example.md`: bounded synthetic paths and revisions, independent expected results, operator steps, completed example in the existing record format, and isolated negative/interruption cases with actual outcomes. Keep those data synthetic and the exercise reproducible; the fresh check reads the example evidence rather than performing a live survey.
- **Only on a demonstrated structural gap:** expected additional paths are `scripts/refactoring-survey-coverage.ts` and `tests/tooling/refactoring-survey-coverage.test.ts`, using the existing tooling seam. Record the observed gap and why a small deterministic helper is preferable to the documented Git/set checks. Otherwise deliver the evidence alone and record why the procedure suffices. Do not change project config, lint rules, dependencies or product code.
- The exercise tests what our procedure and record reveal before choosing tickets. Fix record clarity in the example, or refer a defect in the procedure to ticket 03's owning file; any warranted helper diagnostics or fixtures are corrected in the helper and its test. Never test Git, DSH or a library for its own sake. Report actual observations and distinguish omissions from findings.

## Acceptance criteria

- [ ] T3's complete record shows the fixed source/checklist pins, exact expected classifications and ownership, an untouched authored file, authored test/tooling/configuration and a prototype next to an excluded generated or vendor path. It records all applicable results, exact evidence, a justified `n/a`, cross-area evidence and the fresh independent check's outcome.
- [ ] Separate T3 mutations omit the untouched path, duplicate a primary owner, remove a cell or evidence, and leave an unjustified `n/a`. Also present a structurally filled but unsupported result. The independent pass detects the gaps before selection and each affected result is incomplete, not clean.
- [ ] T4 records a same-pin interruption with only gaps reassigned, then repin variants for a changed shared boundary and a changed checklist rule. Each marks otherwise untouched affected work stale while retaining an unaffected shard. A repeated root cause joins findings without losing any location or checklist reference.
- [ ] T5 records actual outcomes through the existing route and explains why no helper is needed, or documents the concrete gap and tests the smallest helper on positive and negative inputs. It reports only structural omissions, duplicates, missing reasons/evidence and explicitly stale or mismatched entries from the pinned inventory, assignments and record; its diagnostic identifies the affected path, shard or item. It does not infer applicability, stale shared dependencies or semantic coverage, edit code, add a coordinator or introduce a lint gate.
- [ ] Required local checks for the delivered changes are reported; no actual repository-wide survey, product verification, browser, live model or stand is run.
