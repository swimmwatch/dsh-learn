# 02: Read the confirmed course and show its summary

**What to build:** After opening About, the learner sees its authoritative course header and «В курс входят» from a real `getCourse` read, with actual counts and the agreed threshold against the full plan maximum. The same read supplies the other confirmed data that the ready screen uses.

**Blocked by:** [01 — Open About and return to the same library](01-open-from-library.md).

**Group:** 2

**Status:** ready-for-agent

## Inputs

- [Spec D1–D4 and AC4–AC8](../spec.md#implementation-decisions) (45–51, 75–79), [Task's data and contract](../../dsh-learn-roadmap/issues/06-course-about.md#data) (85–120), [`getCourse`](../../../docs/contracts/reading.md#getcourse) (270–319) and [common read errors](../../../docs/contracts/reading.md#общее-для-этого-документа) (9–15). ABOUT-06–11, COURSE-36/101, LIB-43; project the metrics and diagnostic facts consumed by ABOUT-15, LIB-48/54–56 and PASS-13 in 03.
- [CourseView, counts and topics](../../../docs/contracts/entities/course.md#courseview) (667–713), [CourseDescription](../../../docs/contracts/entities/common.md#coursedescription) (1064–1075), [CourseMetrics](../../../docs/contracts/entities/common.md#coursemetrics) (1150–1163) and [passing](../../../docs/business-logic/attempts-scores-progress.md#порог-и-формальное-прохождение) (184–195). [PRD §11](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (scenarios 13, 15, 17; 441–445), [TD §4.1](../../dsh-learn/technical-design.md#41-принято-resthttp-и-rpc-по-назначению) (127–140), [DIAG-34](../../../docs/business-logic/onboarding-and-diagnostic.md#диагностика-вне-нового-курса) (212–220) and [LIB-56](../../../docs/business-logic/library-and-navigation.md#12-правила) (55–62).
- [Shared mechanisms](../../../docs/ARCHITECTURE.md#shared-mechanisms) (66–101, 105–123), [Task 54 register](../../dsh-learn-roadmap-54/map.md#adaptation-register) (60–72), [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление) (5–11). [Current authority readers](../../../packages/learn/src/host/library/storage/course-list.ts#L36-L85), [recipient diagnostic capture](../../../packages/learn/src/host/library/storage/course-list.ts#L87-L149) and [shared projection](../../../packages/learn/src/host/library/model.ts#L47-L126). Use the existing store and committed pointers; do not reconstruct About by joining a separate list result with an unrelated read.

## LIB-ABOUT design

Ready header, counts and threshold only; 03 owns the formal-result and diagnostic presentation. Paths relative to the [capture root](../../dsh-learn-roadmap/screens.md#where-the-designs-are).

| State | Board ID | Snapshot path |
| --- | --- | --- |
| `01 Normal / Course 300 / About / Full content` | `cce83b1c-a731-8066-8008-f1042ed81b2c` | `V300-01/cce83b1c-a731-8066-8008-f1042ed81b2c.png` |
| `01 Normal / Course 480 / About / Full content` | `6355b972-e08b-8059-8008-f104ef885052` | `V480-01/6355b972-e08b-8059-8008-f104ef885052.png` (geometry; text from 640) |
| `01 Normal / Course 640 / About / Full content` | `6355b972-e08b-8059-8008-f1051e8c6755` | `V640-01/6355b972-e08b-8059-8008-f1051e8c6755.png` |
| `01 Normal / Course 1440 / About / Full content` | `f8154918-27cf-80ee-8008-f1980f3efcbe` | `V1440-01/f8154918-27cf-80ee-8008-f1980f3efcbe.png` |

**Expected changes:** Under `packages/learn/src/`, `host/{types.ts,rpc.ts,index.ts,library/index.ts,library/service.ts,library/model.ts,library/storage/course-list.ts}` (addressed read in the existing fact/snapshot owners); `client/{host-types.ts,index.ts,library/window.ts,library/about-page.tsx}` (initial read and data binding into the summary from 01). Reuse `tests/integration/library/native-rpc.test.ts`, the temporary-store suite at `tests/integration/library/course-list-snapshot.test.ts`, and the composed navigation test from 01. Forecast: about 31–38 KB of document inputs, about 10 code inputs, and 270–330 changed lines. The main changes are the snapshot/projection, typed operation, initial delivery and owned integration cases. The wider path list includes thin imports and registration in existing roots; do not split those responsibilities to meet a file count. No new schema, export entry, writer or second summary renderer. 04 can use the same summary with its matching-row fallback while 03 adds successful description and result markup. Neither parallel ticket changes the summary input contract.

**Test seams and failure owners:** One real normal `getCourse` in the existing composed `native-rpc` integration; request/result or error mapping failure changes `packages/learn/src/host/rpc.ts` or `packages/learn/src/host/types.ts`, not the Gateway. Use the existing temporary native-store snapshot pattern and typed substitutes for validation, active/absent/deleting/draft state, damaged/newer dependencies, scoped diagnostics and confirmed pointer/count cases; fix `packages/learn/src/host/library/storage/course-list.ts`, `packages/learn/src/host/library/service.ts` or `packages/learn/src/host/library/model.ts` according to the failing owner. In 01's `apply(ctx)` test use an independently supplied `CourseView` to show the authoritative header/counts replacing the row values, without writes; fix `packages/learn/src/client/library/about-content.tsx` or `packages/learn/src/client/library/window.ts` for markup or initial read identity. No reconnect, crash, decoder or SQLite proof.

## Acceptance criteria

- [ ] The actual typed `getCourse` route takes one course UUID after native admission and rejects a bad business input before repository access. Return the complete panel `CourseView` from one current profile snapshot, only for the requested active course; no agent/private fields or writes.
- [ ] The typed read distinguishes not found (including draft), deleting, store unavailable, and damaged/newer required content. An unreadable record is not a successful empty description. The normal adapter path returns a decoded response through the existing service and the panel reads it.
- [ ] The ready summary counts all plan modules, prepared modules and only the lessons/steps from confirmed compositions. With none prepared, the prepared counts are zero and the topic data remains in order. Never count future or unconfirmed pointers. Use the same calculations as 05.
- [ ] Once a current read succeeds, the header and summary show its actual counts and threshold/full plan maximum rather than the earlier row's values. A read without a row uses its course header without invented counts. The canonical result already carries the independent score, progress and reachability data for 03; do not make a client-side copy of the calculation.
- [ ] An installed course awaiting diagnosis is readable and returns `awaitingDiagnostic: true` and `canContinue: false`; no chat opens or receives a message. The raw read-only rules, description and topic data are returned by the same snapshot, not by a second request.
