# 07: Correct one proven, disjoint Learn theme defect

**What to build:** Restore one learner-visible role or interaction whose failure is reproduced
and demonstrably owned by Learn, with no change to vendor output or parallel work.

**Blocked by:** 01, 02, 03, 04, 05. Entry to a code change is additionally conditional on the
matching owned failure, applicable current visual input and exact disjoint production/test paths.

**Status:** ready-for-agent

## Inputs, states and permitted candidates

- [Spec D5](../spec.md#L157-L183), the specific failed witness and affected consumers from 01–05,
  [branch and design evidence rules](../map.md#L92-L143). Start with no presumption of a defect or
  eligible path. Use the failure's exact state/width/mode and original `rootId` or native specimen;
  do not create a new state ID or change a sibling for which no failure is proved.
- Before coding, record the single failure owner and exact edit set. These are candidate seams,
  not an allowlist exempt from overlap checks or a list of changes to make:

| Witness | Possible Learn production path | Smallest existing test path if the owned behavior changes |
| --- | --- | --- |
| `NAV-PROGRAM` ink/metrics | [program-style.ts](../../../packages/learn/src/client/reading/program-style.ts#L17-L25) | [program-page.test.tsx](../../../tests/client/program-page.test.tsx); actual paint in existing Playwright |
| `TEXT-STEP` saved-source control or link role | [step-source.tsx](../../../packages/learn/src/client/reading/step-source.tsx#L80-L100) or [lesson-styles.ts](../../../packages/learn/src/client/reading/lesson-styles.ts#L200-L206) | [step-source-image.test.tsx](../../../tests/client/step-source-image.test.tsx#L203-L245); paint and focus via existing installed case |
| DSL-83 Learn descriptor | [index.ts](../../../packages/learn/src/client/index.ts#L60-L68) | [panel.test.tsx](../../../tests/client/panel.test.tsx#L77-L98); no change if native ownership |

Expected code change if admissible: one narrow production owner and its focused existing test
where useful, plus this ticket evidence. For an eligible cause not in the table, name the exact
owner/test and prove the same bounded scope before editing. A shared role is not automatically
disjoint. If more than one distinct behavior is proved, split before edits rather than expanding
this slice. If none qualifies, change only this ticket: record no edit or defer affected work.

## Acceptance criteria

- [ ] Record a reproducible current failure, Learn-owned cause and applicable visual original
  (or approved native specimen). Incomplete input, unresolved attribution and SDK/theme defects
  do not license a patch. Reuse verified originals; use the established batch only if missing.
- [ ] Prove both production and test paths disjoint against fresh `main` and active DSL-12/21/47
  diffs and planned/in-flight paths. Refresh heads before integration and repeat if moved. An
  ambiguous or overlapping file stays untouched; this technical check requires no new owner approval.
- [ ] For one eligible cause, use the smallest existing native role with no vendor workaround.
  Apply shared semantic, 2/4/8/12 px radius and typography guidance only where affected. Run the
  minimal existing focused test and the live failing witness, including only affected consumers.
- [ ] Record first failure, changed scope and exact recheck. Keep the project's review/corrected
  integration gates for actual code. No redundant run for a docs-only/no-edit disposition.
- [ ] If no correction qualifies, explicitly close this work item as no edit or hand off the
  deferred case with its reason and final gate impact; never mark an unaffected or untested case passed.
