# 05: Derive the recipient diagnostic wait

**What to build:** An installed course that awaits recipient diagnosis reads as waiting, without hiding the course, treating the score as admission, or starting diagnosis from a read.

**Blocked by:** [01 — readable course snapshot](01-project-course-snapshot.md).

**Group:** 2

**Status:** claimed

## Inputs

- [Spec D4–D5 and T1](../spec.md#implementation-decisions) (54–56, 80); [DIAG-34/41](../../../docs/business-logic/onboarding-and-diagnostic.md#диагностика-вне-нового-курса) (212–227); [DiagnosticRecord](../../../docs/contracts/entities/learner.md#diagnosticrecord) (106–136); [library rules](../../../docs/business-logic/library-and-navigation.md#12-правила) (61–63) and [projection](../../../docs/contracts/reading.md#listcourses) (129–137, 161–169). LIB-55/56, COURSE-101.
- [Existing schema](../../../packages/learn/src/host/storage/native-domain.ts) (22–37) and [generation inventory](../../../packages/learn/src/host/storage/generation-history.ts) (3–24, 37–56); [persistence fence](../../../docs/contracts/entities/persistence.md#storestaterecord) (42–88), [Architecture scopes](../../../docs/ARCHITECTURE.md#native-write-scopes) and 01's existing projection handoff. Recheck the schema after the approved main update before adding a table.

**Design:** Data only. LIB-55/56 row has no full board; 09 renders it by the [approved row decision](../spec.md#screen-and-component-trace) with C-13 as status reference, not a new layout.

**Expected changes:** `packages/learn/src/host/library/{model.ts,storage/course-list.ts}` and an owned diagnostic record/parser if the real schema requires one; `packages/learn/src/host/storage/{native-domain.ts,generation-history.ts}` only for an actual new record kind/table, and `tests/integration/library/diagnostic-projection.test.ts` using the existing fence assertions. Selector/transport/authoring writer untouched. Forecast: about 16 KB docs, 6 code inputs, 220–290 changed lines in about 5–6 files.

**Test seam:** Existing temporary store and typed record/projection inputs. Tests seed only owned temporary records; the disposable sample fixture need not invent an installed-course writer. No separate database or native cleanup experiment.

## Acceptance criteria

- [ ] For an active installed course with no finished required diagnostic, the projection exposes `awaitingDiagnostic` and no continue eligibility; an ended required diagnostic lifts the wait, including a valid «не знаю» outcome. An optional diagnostic or any score is not a substitute for completion.
- [ ] The same typed course snapshot yields the resulting item; an unreadable/newer diagnostic needed for it is preserved and is not treated as a successful diagnostic or coerced into a normal record.
- [ ] If the implementation adds a native table/kind, the existing generation inventory is appended and the existing fence prevents mutation/cleanup under an unknown generation. No production diagnostic write API, saved wait flag, or parallel store is introduced.

## Comments

- 2026-12-26 — The merged base had no diagnostic table. The native domain now includes `diagnostics` v1 at store generation **5**. This ticket owns the read, not a writer; the waiting fact is not stored. The parent integrates `bindDiagnosticRecords(store, diagnose)` into the Host's existing inventory callback after ticket 06.

| Rule | Code | Named test |
| --- | --- | --- |
| D4–D5, DIAG-34/41, LIB-55: an active installed course without finished required diagnosis remains in the list and cannot continue | `capture` in `storage/course-list.ts`; `projectCourseListItem` in `model.ts` | `keeps an installed course with no diagnostic in the library without continuation`; `does not use a … diagnostic to open the installed course` (unfinished, not started) |
| D4, DIAG-34/46/47, `listCourses` 129–137 and 161–169: completion can be «не знаю», an optional diagnosis is not completion, and neither the answer nor the score doubles as admission or credit | `readRecipientDiagnostics`, `validFinished`, `projectCourseListItem` | `reads finished required diagnosis with a do-not-know answer through the native store`; `does not use a finished optional diagnostic to open the installed course`; `does not use a passing score as a substitute for the diagnostic` |
| `DiagnosticRecord` and its nested types, DIAG-31/42 and [diagnostic update's completion rule](../../../docs/contracts/creation-course.md#learn_learner_writediagnostic-update): strict IDs, timestamps and enums, unique and linked question/premise IDs, consistent finish timestamp, at least one answered required question with no omissions, and the recorded premise outcomes | `parseDiagnosticRecord`, `validRecord` and `validFinished` in `storage/diagnostic-record.ts`; existing envelope classifier | `preserves bounded local premise and question IDs without coercion`; `keeps a diagnostic that is … distinct from absence` (missing or inconsistent finish, empty or unanswered required block, premise results, duplicate and foreign premise IDs, surplus score, bad answer date type, mismatched key) |
| COURSE-101, persistence 22–36/70–88, `listCourses` 158–169: unreadable data remains unchanged, visible separately only where it affects the result; honest known title; metadata-only diagnostics; never infer a course from a diagnostic ID | `bindDiagnosticRecords`, `readRecipientDiagnostics`, `capture` | `preserves a newer diagnostic and exposes an upgrade problem when completion is unknown`; `reads diagnostics once and keeps an unrelated installed course usable`; `does not use a foreign course diagnostic to open the installed course`; `uses … to fence the existing write and cleanup scope` |
| D5/T1, 01 handoff, Shared mechanisms / Native write scopes: one same-profile snapshot, exact injected plan and composition authorities retained, no course text/files or parallel store; no write, chat start, or saved wait flag (LIB-56 explanation is 09) | `capture`, `readModules`, `bindCourseListSnapshot`, and pure `projectCourseListItem`; native raw table is read-only here | `reads finished required diagnosis with a do-not-know answer through the native store` (exact metadata table access); `reads diagnostics once and keeps an unrelated installed course usable`; 01's `reads profile authority and preserves unreadable rows without loading step texts` (including no diagnostic read for authored-only facts) |
| Persistence 42–88 / COURSE-103: append one generation, leave prior versions and preservation reasons alone, use the existing inventory and never mutate or clean under unknown generation or ownership | `native-domain.ts`, `generation-history.ts`, `record-formats.ts`; `inspectPublicationInventory` passes diagnostics into the unchanged fence | `requires a new generation for a change to the live storage inventory`; `requires a new generation when a strict persisted record shape changes`; `keeps published generation entries append-only`; `puts diagnostics behind the existing generation boundary`; `uses … to fence the existing write and cleanup scope` |

- 2026-12-26 — T1 and What to test: one real normal adapter read using owned temporary data. Other diagnostic cases use typed substitutes, retaining the [Task 54 generation evidence](../../dsh-learn-roadmap-54/issues/34-fix-generation-inventory-and-write-fence.md#comments) and [Task 60 recovery evidence](../../dsh-learn-roadmap-60/issues/13-prove-crash-recovery.md#decided-by-dot) instead of repeating native cleanup or recovery experiments.
