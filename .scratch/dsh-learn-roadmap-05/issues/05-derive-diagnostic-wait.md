# 05: Derive the recipient diagnostic wait

**What to build:** An installed course that awaits recipient diagnosis reads as waiting, without hiding the course, treating the score as admission, or starting diagnosis from a read.

**Blocked by:** [01 — readable course snapshot](01-project-course-snapshot.md).

**Group:** 2

**Status:** ready-for-agent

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
