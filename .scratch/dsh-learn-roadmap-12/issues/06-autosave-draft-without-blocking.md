# 06: Autosave a draft without blocking navigation

**What to build:** Typing in the real fixture input saves the answer through the existing owner RPC and lets the learner leave without waiting. The open window retains edits on a failed or slow save, and returning after reload or failure reads the last actually saved draft. No submission, recovery subsystem, confirmation, browser persistence or loss guarantee.

**Blocked by:** [05 — Open a text exercise with its saved draft](05-open-text-exercise-with-saved-draft.md) (strict published form, classified records, native readback and existing input).

**Status:** ready-for-agent

## Inputs and states

- [Spec D4–D6](../spec.md#L75-L93), [saveDraft](../../../docs/contracts/exercises.md#L20-L54), [autosave](../../../docs/contracts/conventions.md#L468-L484), [window copies](../../../docs/contracts/conventions.md#L553-L576) and [authoritative acknowledgement](../../../docs/ARCHITECTURE.md#L185-L189). Q1 is the [owner's answer](../../dsh-learn-roadmap/issues/12-continue-where-left.md#L200-L203). Use existing native course queue and typed publication fence; never decide success from transmission alone.
- **C-06** `Text · Empty`, `Filled` and focus, **C-12** «Не удалось сохранить черновик», **C-05** local feedback, and the unchanged ordinary **`READING`** step context: [exact IDs and original paths](../map.md#existing-state-ids-and-original-paths). Do not reproduce the C-12 claim that a request necessarily was not sent, or any separate Run/Check status or REQ-STATUS dialog.

## Expected file writes

- Host: a draft command owner under `packages/learn/src/host/reading/service/` and guarded record write under `packages/learn/src/host/reading/storage/`, using 05's classifiers and existing native course-scope adapter. Thin bindings in `packages/learn/src/host/reading/index.ts`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/rpc.ts`, `packages/learn/src/host/types.ts`; `packages/learn/src/host/library/events/index.ts` only if a narrow invalidation adapter is needed. No new table, storage generation ordinal or independent worker here.
- Client: narrow shared draft scheduling owner in `packages/learn/src/client/reading/` and hooks into `packages/learn/src/client/library/window.ts`, `packages/learn/src/client/panel.tsx` (the established visibility boundary), `packages/learn/src/client/reading/step-material.tsx` and `packages/learn/src/client/reading/lesson-copy.ts`; thin `packages/learn/src/client/reading/api.ts` and `packages/learn/src/client/host-types.ts` bindings. Keep the queue one per window/step, not one per editor/copy or per event. Full conflict and earlier-answer interaction belongs to 07.
- Focused evidence: new command and mounted draft cases at current seams (`tests/host/reading/save-draft.test.ts`, `tests/client/draft-save.test.tsx`), plus the existing `tests/integration/library/native-rpc.test.ts` and `tests/integration/storage-generation.test.ts` for ordinary acknowledged write/reopen and new preservation behavior. Target ≈315–365 changed lines with the existing owners; no duplicate timer, recovery or storage tests.
- Reserve only the addressed scenario-10 witness in `tests/e2e/russian-design-reading.ts` and, if its existing route needs a caller, the scoped `tests/e2e/stand.spec.ts` hook. Use 05's fixture, no new mode/runner/port binding or mock activity/draft as product evidence. This reservation serves later T5; no stand or browser run in this ticket.

## Acceptance criteria

- [ ] `saveDraft` validates the complete addressed course, step/version/variant, input shape/length and revision in the existing scope. It accepts validly shaped incomplete/empty data, stores one current draft with incremented revision and null `resetFromRevision` on real change, and never submits or changes attempts, marks, points or course change number. Normal wire/domain refusals retain their documented code/details.
- [ ] Equal replay does not write or emit; different stale input returns exact `dsh-learn/draft-conflict` and `current` without replacing it. Emit one scoped `draft` only after a confirmed change and scope release. Preserve a damaged value before replacing it after actual new learner input; newer or unknown state does not authorize an overwrite, cleanup, retry or success notice.
- [ ] One shared queue across copies admits one outstanding request per step, captures the latest input and uses the existing one-second pause and five-second continuous cadence. Step exit, `visible: false`, page hidden and close attempt the send without delay to navigation. A late save cannot change another step or edit; no write for unchanged/placeholder contents.
- [ ] A normal write failure/lost response leaves current input in memory with the exact notice and ordinary retry, including contracted timed/next-edit retry where the existing guards permit it. On reopening read only the last actually durable draft, never promise a five-second loss cap. A confirmed ordinary save survives native reopen; neither a mock close nor HTTP dispatch alone proves durable success.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| D4/D5 / T2–T3; draft service and guarded storage writer | Typed service cases for admission/limits/version/revision, equal retry and real stored conflict, damaged preservation, newer/unknown refusal; extend the native path once for exact acknowledgement, one event and durable reopen. No unchanged-event replay check in every transport. |
| D6 / T4; draft scheduler and window visibility binding | Mounted controllable-clock test of one/five seconds, input during write, switch/hide/close attempt, a late refusal and retained input, retry and unchanged guards. Assert independent requests and state, not platform timer internals. |
| T5 later; existing Russian reading witness | Verify actual native typed edit and same-profile readback, not required as an implementer test. Keep crafted timing/refusals separate from the installed lifecycle result. |

## Comments

- Planned only. Q1 is the sole restart guarantee; Q2 and cross-window choice are handled by 07. T5 is executed later on the integrated candidate under the ordinary product-check route.
