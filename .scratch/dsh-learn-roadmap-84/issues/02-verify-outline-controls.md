# 02: Verify native course outline and reading controls

**What to build:** Verify one existing reading interaction: opening the course outline on a prepared lesson, folding/reopening its module, and returning focus to reading, including the already available source dialog. State and focus remain immediate and useful with either input modality and reduced motion. Record the existing integration if it passes; correct only a reproducible Learn-side control defect in this slice.

**Blocked by:** None (G1; execute only after the plan is approved and the group is started).

**Status:** ready-for-agent

## Inputs

- [Spec S06–S14](../spec.md#L22-L30), [D2–D6](../spec.md#L38-L56), [outline/step and check mappings](../spec.md#L105-L117). [Task behavior and criteria](../../dsh-learn-roadmap/issues/84-native-panel-motion.md#L41-L73) and [native menu/disclosure/overlay evidence](../../dsh-learn-roadmap/issues/84-native-panel-motion.md#L102-L108).
- [NAV-25/27/28/40/46](../../../docs/business-logic/library-and-navigation.md#L286-L296), [navigation source conflict settlement](../../../docs/business-logic/library-and-navigation.md#L466-L474), [DSL-79 fixture and scoped reads](../../dsh-learn-roadmap-79/spec.md#L24-L50), and [control and geometry criteria](../../../docs/agents/design-acceptance.md#L7-L31).
- Current [module disclosure and selected lesson](../../../packages/learn/src/client/reading/outline.tsx#L70-L140), [frame toggle, resize and Escape routing](../../../packages/learn/src/client/reading/lesson-frame.tsx#L130-L223), [outline control styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L258-L299) and [existing source dialog](../../../packages/learn/src/client/reading/step-source.tsx#L274-L295). Read only the named test slices below.

## Screen and state addresses

- The [exact Ticket 02 table and PNG paths](../map.md#ticket-02-outline-and-reading-addresses) cover `NAV-PROGRAM` OUTLINE-21/22 (six narrow states) and `TEXT-STEP` (16: TEXT-READY/PENDING/REFUSAL, the corresponding HIDDEN variants, and TEXT-OUTLINE-REFUSAL). Open applicable originals before a proposed correction. Verify the existing module marker, chevron, current lesson, pin/outline trigger, lesson strip and distinct local error/retry; keep readable material beside a wide outline-only refusal. Do not infer motion or request semantics from stills.
- [C-02, C-05 and C-11](../map.md#component-sheets) supply control/focus, regional error and native overlay references. Existing source focus/return is an interaction witness in the reading fixture; there is no new source board, write-outcome dialog or generic tree. Program destination entry belongs to 01, not a prerequisite for this slice.

## Expected files and focused checks

Expected tracked change: this ticket's answer only; baseline product and test diff 0. For a demonstrated local gap, adjust only the affected existing disclosure/trigger/focus props or their local treatment and the smallest existing regression witness. `outline.tsx`, `lesson-frame.tsx` and `lesson-styles.ts` contain regions shared with DSL-11 or DSL-85: consult Dot for the exact non-overlapping hunk before touching one. Source dialog composition may be inspected; no host Modal patch or new source operation. Plan: about 24–32 KB of document excerpts, at most 8 code/test inputs, and at most about 120 changed lines in four files including the receipt for a contingent correction; leave other owners' defects to them.

| Rule / decision | Owned location to inspect if it fails | Smallest sufficient witness |
| --- | --- | --- |
| NAV-25/40/46; D3–D4 | Control-only [module disclosure props](../../../packages/learn/src/client/reading/outline.tsx#L79-L139) or [focus styling](../../../packages/learn/src/client/reading/lesson-styles.ts#L258-L299), not the meter/metric region. | Reuse the mounted [collapse and current-module witness](../../../tests/client/lesson-frame.test.tsx#L231-L274) and [isolated outline Retry witness](../../../tests/client/lesson-frame.test.tsx#L326-L379). A local fold must preserve the lesson and not issue a request or indicator; use the existing distinguishable failed-outline path only if that rule still needs a witness. |
| NAV-27/28; D2–D5 | Trigger/focus portion of [the reading frame](../../../packages/learn/src/client/reading/lesson-frame.tsx#L130-L223), not DSL-85's layout transition or DSL-11's values. | Reuse [overlay/resize/selection](../../../tests/client/lesson-frame.test.tsx#L276-L325) and the existing [real outline input witness](../../../tests/e2e/russian-design-reading.ts#L1365-L1440). At the coordinator's [joint product/design check](../map.md#execution-and-evidence-after-approval), show rapid fold/reopen, real keyboard and pointer focus, and reduced motion with the same current lesson; sample common frame and scroll without treating local expansion as a jump. |
| Existing source modal and D3–D5 | Learn's [source dialog integration](../../../packages/learn/src/client/reading/step-source.tsx#L274-L295) only; preserve its native Modal and read scope. | Reuse the [mounted exact source and focus-return case](../../../tests/client/step-source-image.test.tsx#L204-L245) and one [existing native source-dialog path](../../../tests/e2e/stand.spec.ts#L1237-L1298) if an equivalent matched candidate receipt is absent. Confirm the same chip regains focus and the step/outline stays current. Use the existing [reduced-motion media pattern](../../../tests/e2e/stand.spec.ts#L1948-L1968) on the Learn witness only, not a test of Modal internals or another full source lifecycle. |

If the mounted evidence must run, select only applicable cases in the existing lesson-frame or source-image suite. Ticket implementers do not start a stand. Hand off unobserved product/design evidence explicitly; do not use a mounted test as proof of browser motion, focus paint, contrast or geometry.

## Acceptance criteria

- [ ] A prepared module folds and unfolds promptly via its existing `DisclosureRow` by mouse or keyboard. The current lesson remains identified, unprepared modules are not actionable disclosures, and a local fold sends no read/write or loading indicator. No second effect or animated height wrapper.
- [ ] The native outline control keeps its accessible expanded state, existing pin/close behavior and Escape/focus return on narrow and adjacent layouts. Resize and rapid input leave the latest local state and reading context usable; no popup replacement, stale effect or new loading state.
- [ ] Source inspection uses the existing Modal. Close/Escape restores usable focus to the invoking chip without altering the lesson, outline selection or confirmed learner data. The outline-only error keeps readable material and a local Retry.
- [ ] The addressed installed witness preserves readable current state and focus without delay under reduced motion, verifies real pointer/keyboard behavior, stable shared regions and applicable design/theme states, and distinguishes intended local reflow from a jump. Keep the candidate and any missed cell explicit.
- [ ] The answer records matching focused evidence, the coordinator's outstanding installed witnesses and either a verified no-change result or the smallest reproduced Learn-side correction. No separate vendor test, duplicate effect, scope change or shared-file edit without coordination.
