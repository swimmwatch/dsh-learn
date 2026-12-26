# 04: Query one canonical library page

**What to build:** A typed library query returns the page, count and unreadable entries for the learner's allowed view and title query, or a precise failure without touching the repository on invalid input.

**Blocked by:** [01 — readable course snapshot](01-project-course-snapshot.md).

**Group:** 2

**Status:** ready-for-agent

## Inputs

- [Spec D2–D4/D10 and T1](../spec.md#implementation-decisions) (50–54, 66–74, 80); [list contract](../../../docs/contracts/reading.md#listcourses) (108–159, 175–198); [list/input conventions](../../../docs/contracts/conventions.md#проверка-входа) (99–124, 325–351). LIB-30–44/50, COURSE-101.
- [Task 54 register](../../dsh-learn-roadmap-54/map.md#adaptation-register) (61–70) and adaptations [17](../../dsh-learn-roadmap-54/issues/17-track-request-error-adapters.md#dsh-learn-adaptation), [18](../../dsh-learn-roadmap-54/issues/18-track-input-forms.md#dsh-learn-adaptation), [19](../../dsh-learn-roadmap-54/issues/19-track-filtering-and-listing.md#dsh-learn-adaptation), [20](../../dsh-learn-roadmap-54/issues/20-track-specification-predicates.md#dsh-learn-adaptation) (13–19 each). [Typed issues and error declarations](../../../packages/learn/src/host/types.ts) (4–20, 53–67); [shared input limits owner](https://github.com/swimmwatch/dsh-learn/blob/202bd6de72887be0179ec374169106db337bd4e5/docs/ARCHITECTURE.md#shared-mechanisms) (65–79) and 01's public snapshot/projection handoff only.

**Design:** No new screen; API supports `LIB-LIST` and `LIB-ERROR` in 09–11. No abort or lifecycle logic from the Client is placed here.

**Expected changes:** `packages/learn/src/host/library/{index.ts,service.ts}` and feature query/request definitions where required, `packages/learn/src/host/types.ts` only for public list request/result declarations, and `tests/host/library/list-courses.test.ts`. Reuse existing input-limit logic if applicable without adding a generic Forms layer. Do not edit 05's diagnostic registration or 06's stream contract; 07 adds the native adapter. Forecast: about 23 KB docs, 5–7 code inputs, 275–315 changed lines in about 5–6 files.

**Test seam:** Typed snapshot fake at the feature boundary; independent literals for issues and canonical page fields. Reuse 01 for actual store classification and 07 for one real generated call.

## Acceptance criteria

- [ ] Only `active` records enter the list. Allowlisted `section`, activity and title substring combine as AND; trim and use NFC/case/`ё` equivalence, take `%`, `*` and `.` literally, and treat blank as no search. No other filter or sort mode leaks into the service.
- [ ] Both sort modes use their exact grouping/timestamps and stable `courseId` tie-breaker. Derive canonical items and count from one snapshot; unreadable entries remain separate from filters, result ordering and count.
- [ ] Default offset/limit are 0/5. Accept integer limits 1–50, return the actual last page when the requested offset reaches/exceeds total (the 11-to-10 regression yields offset 5), or offset 0 when empty; return correct `hasMore`.
- [ ] Reject invalid typed bounds before any repository call with the contractual field issues (e.g. numeric zero for `limit`); preserve missing/null/invalid distinctions where defined. Native bad types and surplus properties are not re-decoded here. Unavailable store is a distinct typed result, not a partial/empty success.
