# 02: Keep reading stable while an image loads or fails

**What to build:** Keep the learner's caption, alternative, source, surrounding text and Next usable
when a protected lesson image is delayed or fails. Keep any layout effect local to the figure.

**Blocked by:** None (can start immediately after plan approval).

**Status:** ready-for-agent

## Inputs

- [Spec D5](../spec.md#L94-L106) and [fixture/browser scope](../spec.md#L187-L199),
  [Task T12 and acceptance](../../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#L68-L78),
  [STEP-18/25](../../../docs/business-logic/lesson-steps.md#L40-L46), [STEP-21](../../../docs/business-logic/lesson-steps.md#L60-L65),
  [image view](../../../docs/contracts/entities/course.md#L901-L918) and [protected file response](../../../docs/contracts/reading.md#L1195-L1227).
- [Existing figure](../../../packages/learn/src/client/reading/step-image.tsx#L20-L79), [material source association](../../../packages/learn/src/client/reading/step-material.tsx#L126-L166),
  [real SVG/caption seed](../../../tests/fixtures/sample-course/reading-fixture.ts#L629-L661) and
  [issued image failure/omission assertions](../../../tests/client/step-source-image.test.tsx#L344-L462).

## Boards and states

- `TEXT-STEP` ready is the material context, not a held-image board. Use, for example,
  `design/6355b972-e08b-8059-8008-f1051e88fbad.png` (`Sidebar 640 / 03 text`) and
  `design/56dfeee2-bda7-806c-8008-f105dc7728ee.png` (1440 hidden outline), through the bottom of the
  [ready lesson](../map.md#text-step-originals). Their code/text hierarchy is not a new requirement for this ticket.
- `C-07` `design/e24280e9-9035-8039-8008-eaad05658600.png` is the available/earlier/unavailable
  source context. **T12** is a runtime witness: real issued image, known-size pending → loaded where
  known, unknown-size pending → loaded, local failure → Retry, and absent without fetch. `Loading / text`
  and `Error / text / load` are step reads, not media boards. No invented Penpot state.

## Change boundary and tests

- Expected writes: `packages/learn/src/client/reading/step-image.tsx`,
  `tests/client/step-source-image.test.tsx` and `tests/e2e/russian-design-reading.ts` only. Keep the
  figure slot and computed dimensions local to `StepImage`; no shared lesson stylesheet, material
  wrapper or seed change in parallel with 01. If an owned slot cannot be finished without a shared
  edit, replan that file before work, not a duplicate frame or style owner. Budget: about 220–290
  lines in three files; no generalized interceptor.
- Mounted `apply(ctx)` owns the alt, Retry, focus and issued-address cases. Extend the existing
  [exact image retry test](../../../tests/client/step-source-image.test.tsx#L344-L436) only where
  the new slot changes an observable result; a failure points to `step-image.tsx`. Keep native
  source safety and omitted/unavailable coverage separate; do not retest browser loading.
- In the [existing Russian reading page](../../../tests/e2e/russian-design-reading.ts#L92-L123),
  use its owned page-local control boundary for only the exact, already issued image GET. Verify an
  ordinary native load, then hold/refuse only the matched response and clean up its handler. On the
  same fixture use test-local presentation data for a visible text witness below the image and a
  source association where the original seed lacks them. Do not change the seed, DTO or common unary
  interceptor. Measure offsets of figure, following text, Next and shared edges before/during/after
  against the current pane, independent of ticket 01/03 geometry. An incorrect Learn displacement
  points to the figure. If the existing page boundary cannot prove the required case, report that
  exact witness gap before claiming completion; no new test seam or mount-only substitute for pixels.

## Acceptance criteria

- [ ] Pending and failed image states preserve surrounding prose, caption, visible alt and source association; a local failure does not replace the step. The accessible alternative is not duplicated after loading.
- [ ] Local Retry uses only the same authorized image address, with sensible focus and no step reread. Omitted/unavailable files keep their distinct explanation and do not fetch or expose an invalid action.
- [ ] With trusted dimensions known in advance for that exact image, its slot is reserved before load and later text does not shift. Do not invent dimensions in the DTO or count the decoded/fixture SVG size as pre-load evidence.
- [ ] Without known dimensions, the local fallback is bounded and the resulting movement is measured, not declared zero. Keep actual file access, retention, layout measurements and synthetic display values separate in the receipt.
