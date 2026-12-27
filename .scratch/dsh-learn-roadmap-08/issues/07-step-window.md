# 07: Load and reconcile the step in LibraryWindow

**What to build:** Select and read the intended text step, and keep it current without late replies, refreshes or other tab copies replacing what the learner is reading.

**Blocked by:** 06 and the [merged Task 06 UI gate](../map.md#groups-and-blocking-edges).

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec D5/D7 and mounted tests](../spec.md#L56-L64), [step refresh table](../../../docs/contracts/reading.md#L597-L631), [window copies and one stream](../../../docs/contracts/conventions.md#L548-L585), [event routing](../../../docs/contracts/conventions.md#L601-L625), NAV-30/31/34/35/37/46/48 and STEP-19–23 in [the Task rule table](../../dsh-learn-roadmap/issues/08-text-step.md#L62-L75).
- [07 Client owner summary](../../../docs/ARCHITECTURE.md#L128-L134), [selection and invalidation](../../../packages/learn/src/client/library/window.ts#L214-L331), [refresh and cancellation](../../../packages/learn/src/client/library/window.ts#L444-L554), [existing stream notice](../../../packages/learn/src/client/watch-changes.ts#L15-L25) and [mount](../../../packages/learn/src/client/index.ts#L21-L41). Work against actual merged 06; preserve About routing/freshness, reuse its methods when applicable and do not duplicate them. 08 owns mounted presentation; this ticket adds neither renderer nor stand action.

## Screens and snapshot paths

Behavior only; 08 owns the [TEXT-STEP state and snapshot table](08-text-material.md#screens-and-snapshot-paths). Freshness/removal have no dedicated boards and reuse the frame's notice treatment.

## Expected changes

Edit `packages/learn/src/client/library/window.ts`, `packages/learn/src/client/watch-changes.ts`, `packages/learn/src/client/index.ts`, `packages/learn/src/client/host-types.ts`, `tests/client/mounted-panel.ts`; add `packages/learn/src/client/reading/step-read.ts`, `tests/client/step-window.test.tsx`. Keep route/selection in `LibraryWindow` and isolate only its step-read responsibility, not another window store. Extend typed substitution at the existing `apply(ctx)` mount. Seven expected files, ~22–30 KB input, 7 code references and ~300 changed lines; streaming and mounting files receive only thin changes.

## Acceptance criteria

- [ ] Enter a prepared lesson/marker and request exactly that course and step. Keep one window-scoped read and subscription across visible copies; another window is independent, later selection aborts or rejects obsolete results, and chat/workspace switches do not select a different step.
- [ ] Keep program and outline independent. Two quick markers, wrong-course events, matching step `progress`, `lessons-opened` and non-resumed recovery use the intended reads; source reads and local outline retry do not restart the shared material read. Return to the library on course removal/deletion.
- [ ] Same version/revision reconciles position and Next in place; a newer presentation updates navigation but preserves text, and a newer semantic version preserves the shown `StepView`. Present a replacement intent; accepting it rereads, and a vanished target is reported without replacing previous material.
- [ ] Current Next and retry intents are revalidated against published order with the same-target error semantics and no marks, saved position, automatic preparation or chat action. Assert calls/state through the existing window/stream owner and mounted test substitution, with 08 checking rendered controls.
