# 06: Project what still blocks the draft's diagnostic step

**What to build:** The existing `learn_course_read:course` answer tells the agent whether a draft still needs its required diagnostic. It distinguishes missing, unfinished, unreadable and finished evidence without changing the existing material or knowledge-base decision.

**Blocked by:** 03 (confirmed diagnostic authority and unsettled-record classification).

**Status:** ready-for-agent

**Screens and states:** No screen, component, board or asset. `draft` + absent or `required`/`in-progress` → `missingForPlan` ends with `diagnostic`; `required`/`finished` removes it. Unreadable remains classified; `optional` and `active` do not add the marker.

**Plan:** ~11 KB of documents; 9 code/test inputs including the established port; ~160–230 changed lines. Two production files and focused fixture updates, aiming for 6 files; adjust the additional existing exact-list consumers only where the new result actually changes them.

## Inputs

- [Spec D7–D8](../spec.md#L61-L74), [course detail and readiness](../../../docs/contracts/creation-course.md#L203-L213), [Task confirmed vs unreadable decision](../../dsh-learn-roadmap/issues/15-start-diagnostic.md#L269-L279), [shared-file reservation](../map.md#shared-changes-and-parallel-ownership).
- [Draft snapshot admission and facts](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L243-L317), [existing projection](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L153-L178) and [assembly seam](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L203-L222), 03's confirmed diagnostic-read boundary, and [snapshot test seam](../../../tests/integration/agent-course-snapshot.test.ts#L495-L533), [readiness fixture](../../../tests/host/reading/read-agent-course.test.ts#L170-L217), [existing public consumer](../../../tests/integration/course-agent-create.test.ts#L230-L250).

## Expected changes

- [Agent course snapshot](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L243-L317): capture one classified diagnostic fact for a draft in the same settled course opening. Reuse 03's acknowledgement guard and the existing classified reader; no separate course lookup or scan of conversations.
- [Agent course view](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L203-L222): compose the diagnostic-only result **after** the existing draft readiness result. Preserve DSL-47's material and knowledge-base work and the existing imports and fields. Dot reserves this slot as in [the map](../map.md#shared-changes-and-parallel-ownership); do not change the body of the material/KB projection to add this marker.
- Primary tests: [agent course snapshot](../../../tests/integration/agent-course-snapshot.test.ts#L495-L533), [read agent course](../../../tests/host/reading/read-agent-course.test.ts#L170-L217), and the [draft creation consumer](../../../tests/integration/course-agent-create.test.ts#L230-L250). Other existing exact-list expectations to reconcile only when affected: [material chat workflow](../../../tests/integration/material-chat-workflow.test.ts#L759-L846), [material updates](../../../tests/host/materials/update-material.test.ts#L397-L416), [native course Host](../../../tests/integration/course-agent-host.test.ts#L382-L413), and [course wiring](../../../tests/host/library/course-agent-wiring.test.ts#L1309-L1327). Keep independent literal lists and any interleaved DSL-47 fields; no refactor or separate ticket just to adjust a fixture.

## Acceptance Criteria

- [ ] A readable draft with no required block, or one still `in-progress`, has `diagnostic` last in `missingForPlan`. Material absence or unreadability and earlier readiness branches cannot hide this independent fact.
- [ ] A confirmed `required`/`finished` removes only `diagnostic` even when every premise is `unverified`, whether optional is absent, open or finished. An active/recipient view does not gain draft readiness requirements.
- [ ] An unreadable or unsettled required record cannot be reported as missing or finished, and cannot imply plan readiness even if there are no other missing reasons. Keep the existing typed unreadable outcome or metadata and all independently established reasons; no content, model/session information or learner text in diagnostics.
- [ ] The assembled course result preserves existing learner/material/KB fields and order, omits no prior field, and reads only the needed diagnostic status; no event, write, progress calculation, knowledge search or plan approval is added.

## Focused check

The snapshot and course projection are failure owners. Use the existing node course snapshot and draft-detail consumer tests to assert exact lists and classification on missing/open/finished/unreadable states with ordinary and unreadable material, plus optional non-blocking. Use the pure read seam only for gaps not observed in the composed snapshot. Do not remove independent literal assertions; run only affected consumer cases when settling expectations.

## Comments

- 2026-12-29 — Implemented on `ticket-dsh-learn-roadmap-15-06` at `02c75a94cf693892d8704f4814f8cd50e050d679`, from `93bc9dab5b2600c6034a4a0c2eacd3c8d98f5409`. The snapshot captures a single classified fact for an admitted draft after its learner and material reads. Only the diagnostic suffix is added after the existing readiness result. Review and group checks remain with the coordinator.

### Rule-to-test self-check

| Rule | Failure owner | Smallest witness and independent assertion |
| --- | --- | --- |
| D7 and preparation decision: known absence/open appends `diagnostic` last, independently of learner, material and gap facts. | [Draft capture](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L250-L269) and [suffix](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L243-L261). | [Snapshot transition](../../../tests/integration/agent-course-snapshot.test.ts#L536-L600) keeps exact missing lists and material metadata on either side of the async conversation lookup; [readiness cases](../../../tests/host/reading/read-agent-course.test.ts#L160-L223) keep gap and language before the diagnostic, including unreadable material. |
| D7: finished required evidence holds even when every premise is unverified and optional is absent/open/finished; optional cannot stand in for required. | [Classified diagnostic capture](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L278-L299). | [Stored completion and optional cases](../../../tests/integration/agent-course-snapshot.test.ts#L602-L675) preserve the exact other reasons; optional alone still leaves the required marker. |
| D7, preparation decision and course detail contract: unreadable is neither absence nor completion; retain independent reasons and safe metadata when the needs list is empty or nonempty. | [Classified capture](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L278-L299) and [suffix](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L243-L261). | [Newer, unassignable and foreign records](../../../tests/integration/agent-course-snapshot.test.ts#L626-L675) verify typed metadata, sanitized keys, no private text and exact marker presence or absence. [Combined unreadability](../../../tests/host/reading/read-agent-course.test.ts#L225-L250) keeps the independent language need and both metadata entries in order. |
| 03 confirmed boundary and D8: one same-opening read after draft admission, no prior-course query; pending or unknown cannot prove absent/finished. | [Capture and reused guard](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L278-L299). | [Provisional completion](../../../tests/integration/agent-course-snapshot.test.ts#L676-L722) makes valid finished bytes visible but returns `storage-unavailable/read-failed`, including after lost acknowledgement. [Independent visibility](../../../tests/integration/agent-course-snapshot.test.ts#L480-L534) still refuses an unproved main reservation. |
| D7/D8 and shared-file reservation: active/recipient gets no draft requirement; preserve native answer, metrics and other learner/material/KB fields and order; no writes, events, progress, search or plan approval. | [Snapshot assembly](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L342-L361) and [view assembly](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L207-L241); source diff is confined to the two reserved read slices. | [Ordinary native opening](../../../tests/integration/agent-course-snapshot.test.ts#L978-L1077) sees no diagnostic read for active, exactly one for draft, and retains active metrics. [Exact course projection](../../../tests/host/reading/read-agent-course.test.ts#L55-L99), [draft creation](../../../tests/integration/course-agent-create.test.ts#L230-L248), [native readback](../../../tests/integration/course-agent-host.test.ts#L407-L420), [material workflow](../../../tests/integration/material-chat-workflow.test.ts#L742-L913), [material update](../../../tests/host/materials/update-material.test.ts#L394-L485), and [Host wiring](../../../tests/host/library/course-agent-wiring.test.ts#L1298-L1332) retain existing fields and exact arrays. |
| Scope: no screen, board or asset; no second workflow. | [Shared changes and parallel ownership](../map.md#shared-changes-and-parallel-ownership). | `git diff --name-only` contains the two reading files, the existing affected tests and this ticket only. No UI, writer, registration or other Task slice changed. |

### Focused receipts

Under `.local/task-runs/dsh-learn-roadmap-15/ticket-06/`, each stem has separate `.refs` (exact command and scope), `.stdout`, `.stderr`, and `.exit` files. No aggregate, stand, browser or model check was run.

- `red-absent` → `green-absent`: focused `pnpm exec vitest run --project node … -t …`; exit 1 for the missing marker, then 0. `red-unsettled` first failed on fixture setup; the corrected `red-unsettled-rerun` failed on an exposed provisional snapshot (exit 1), then `green-unsettled` passed (exit 0).
- `scoped-first` and `scoped-rerun`: tests passed but the 100% branch gate failed (exits 1). The uncovered pre-existing main-reservation refusal is now exercised through the existing snapshot admission witness; no floor or exclusion changed. Early `types-first` and `lint-first` failures were corrected and rerun.
- `scoped-commit`: `VITEST_MAX_WORKERS=2 pnpm exec vitest run --project node --maxWorkers=2` on `agent-course-snapshot.test.ts` and `read-agent-course.test.ts`, with coverage restricted to the two production files and the 100% branch threshold. 45 passed; each production file is 100% on statements, branches, functions and lines; exit 0. LCOV in `scoped-commit-reports/`.
- `consumers-commit`: same worker bound and node project, seven named cases in the five affected consumer files only; 7 passed and 111 unselected; exit 0. Includes the native draft creation/readback and unchanged material decisions.
- At the same code revision, `types-commit` (`pnpm run typecheck`) passed with 99.81% Host and 100% Client type coverage. `lint-commit-src` (ESLint with zero warnings) and `format-commit-src` (Prettier check) passed on the nine changed TypeScript files. `build-commit` (`pnpm run build`) built the Host, types and Web Client. All four exits were 0; `git diff --check` and rule evidence line anchors passed as well.
