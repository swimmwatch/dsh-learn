# 05: Open a text exercise with its saved draft

**What to build:** On the existing disposable sample path, the learner can open the single-line fixture exercise as an ordinary step and see its stored answer, an empty form for an absent draft, or the real unreadable notice. Previous theory remains unchanged on upgrade. This is native publication/fixture → persisted profile → normal typed read → mounted step; authoring and Submit never appear. The read slice uses fixture-supplied values, not a production editing workflow; 06 enables actual autosave.

**Blocked by:** [03 — Show real course activity](03-show-real-course-activity.md) (same Program snapshot), [04 — Restore the chosen course and outline](04-restore-course-and-outline.md) (same native domain, classification and generation history).

**Status:** ready-for-agent

## Inputs and states

- [Spec D4–D5](../spec.md#L75-L87), [Task scope and data](../../dsh-learn-roadmap/issues/12-continue-where-left.md#L31-L41), [existing `getStep`](../../../docs/contracts/reading.md#L548-L595), [draft record](../../../docs/contracts/entities/practice.md#L857-L883) and [draft slot and view](../../../docs/contracts/entities/practice.md#L1150-L1172). [Preservation](../../../docs/contracts/entities/persistence.md#L81-L108) is classification here, replacement only in 06. The [current content parser](../../../packages/learn/src/host/reading/storage/step-content-record.ts#L19-L58) accepts only theory; the [current Program snapshot](../../../packages/learn/src/host/reading/storage/program-snapshot.ts#L94-L138) rejects non-null check versions. The fixture exercise requires a scoped exception for its actual proved form, not a general loosening of either boundary.
- **`READING`** `TEXT-READY` / `TEXT-READY-HIDDEN` provide the ordinary lesson container; **C-06** single-line `Text · Empty`, `Filled` and focus/input specimens, **C-05** local notice; use the [exact IDs/paths](../map.md#existing-state-ids-and-original-paths). The fixture input and `failed` notice have no separate product board. Preserve the step frame and normal theory; don't copy any checking/action sample onto the fixture.

## Expected file writes

- Shared storage reservation: `packages/learn/src/host/storage/native-domain.ts`, `packages/learn/src/host/storage/generation-history.ts`, `packages/learn/src/host/storage/record-formats.ts` and the existing owned inventory/preservation bindings (only the new course-owned `drafts` / `exercise_checks` and `step_contents` record version, preservation layout if needed for later explicit draft replacement). `packages/learn/src/host/reading/storage/course-inventory.ts` and `packages/learn/src/host/authoring/storage/publication-inventory.ts` for classifying these records through the existing ownership flow. No new deletion action or cleanup mechanism. No numerical generation reservation; held older opening translates old text content without changing meaning.
- Reading: `packages/learn/src/host/reading/storage/step-content-record.ts`, `packages/learn/src/host/reading/storage/step-snapshot.ts`, `packages/learn/src/host/reading/storage/program-snapshot.ts`, `packages/learn/src/host/reading/service/step.ts` and `packages/learn/src/host/types.ts`, with a narrow owned schema/reader under `packages/learn/src/host/reading/storage/` if needed. Extend `getStep`/Program data, not a new neighbor RPC. `packages/learn/src/client/reading/step-material.tsx`, `packages/learn/src/client/reading/lesson-copy.ts` and a small colocated fixture exercise display if needed; use the native Input and common feedback, no stand-only path in production logic.
- Only fixture publication: `tests/fixtures/sample-course/reading-fixture.ts` and exact fixture data in `tests/fixtures/sample-course/russian-reading-data.ts` as needed, using its current authority-last and repeat verification ([seeding](../../../tests/fixtures/sample-course/reading-fixture.ts#L243-L275), [publication](../../../tests/fixtures/sample-course/reading-fixture.ts#L509-L537)). Do not alter unrelated fixture cases or publish this form through agent authoring. T5 must type a real draft; don't use seed data as proof that an edited answer survived.
- Evidence: `tests/host/reading/step-content-record.test.ts`, existing `tests/tooling/storage-generation.test.ts` and `tests/integration/storage-generation.test.ts`, shared `tests/integration/library/native-rpc.test.ts` and one current-step rendering case in `tests/client/step-window.test.tsx`. Keep registry, DTO and fixture changes thin, target ≈310–365 changed lines. Safety coverage goes at its existing seam, not in every layer.

## Acceptance criteria

- [ ] A supported prior profile opens and can reopen with its existing courses, content and marks unchanged and the new table slots initially empty. `step_contents` v translation is identity for old theory; the supported inventory classifies exact course-owned exercise and draft keys, rejects newer/unknown ownership and remains guarded by existing recovery and cleanup fences.
- [ ] Only the strict fixture `exercise` step with form `text` and its matching check-key metadata enters the current confirmed Program/Step. Theory `text` keeps its previous path and incompatible, unproved, unprepared or newer content does not become an exercise by inference. No grading or agent tool is exposed.
- [ ] One ordinary generated `getProgram`/`getStep` path displays the fixture at its exact address and version with the stored text (or the absence state), without altering progress, points or attempts. Historic material keeps existing read-only behavior. No «Отправить» or checking action on the fixture.
- [ ] A known unreadable draft returns `DraftSlot` `failed` and shows «Сохранённый ответ не читается» with an empty form; this read does not replace the record. Newer data is not given a writable or empty substitute.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| D4 / T2; `step-content-record.ts`, inventory and native domain | Strict key/content positive and refusal cases, a real prior-profile reopen with exact nonmutation and current inventory. Extend the existing tooling inventory just for new tables/versions; don't restamp to get a pass. |
| D4/D5 / T3–T4; Program/Step read projection and `step-material.tsx` | Same ordinary generated RPC sequence, now with fixture `exercise`, exact text/empty/`failed` and real retained record; mounted consumer confirms address, ordinary shell and no send/check control. The synthetic variant is not a new supported authoring or grading path. |

## Comments

- Planned only. The shared Russian fixture gains scoped real exercise content for T5; the write path and product check are not run from this ticket.
