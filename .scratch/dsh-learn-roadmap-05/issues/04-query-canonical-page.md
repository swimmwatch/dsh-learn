# 04: Query one canonical library page

**What to build:** A typed library query returns the page, count and unreadable entries for the learner's allowed view and title query, or a precise failure without touching the repository on invalid input.

**Blocked by:** [01 — readable course snapshot](01-project-course-snapshot.md).

**Group:** 2

**Status:** claimed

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

## Comments

- 2026-12-26 — The agreed seam is the library feature's `createLibraryService(readSnapshot).listCourses(request)` with a typed snapshot fake; source failures are named beside each test. The adapter in 07 unwraps `kind: 'page'` or maps the typed failure to Remote once. It owns native access/shape (including null, wrong types and surplus fields), cancellation and the existing shared `checkInputLimits(request)` for serialized request bytes; this service only checks shape-valid values and reuses the shared Unicode length measurement. Ticket 05 supplies the diagnostic fact at integration; the branch-local projection call uses the current G1 signature, not a request value. Client search/retry, pagination controls, unavailable/unreadable display and refresh in LIB-32–33/36–38/42–43/50 belong to the stream/Client tickets, not this query.

| Rule | Code | Named test |
| --- | --- | --- |
| D2 / Task 54 17–18 / conventions 99–124: one optional-field DTO with allowlisted section and sort, distinct from persisted records; a typed outcome rather than wire mapping, new decoder or generic Forms layer | `ListCoursesRequest`, `CourseListPage` in `types.ts`; `ListCoursesOutcome`, `createLibraryService` in `library/service.ts`; one native call belongs to 07 | `projects only active courses from one snapshot with canonical defaults`; `rejects invalid typed values before reading: all fields together` |
| D2 / reading 186–194: collect numeric and search violations together before any read, with exact field paths, reasons and limits; never adjust invalid values | `pagingIssue`, `validateBounds` before `readSnapshot` | `rejects invalid typed values before reading` (all fields together, fractional numbers, limit above the maximum) |
| D2 / Task 54 17 / worked `listCourses` example: preserve typed reasons and do not return a partial or empty success when storage is unavailable | `ListCoursesOutcome`, unavailable branch of `listCourses` | `reports unavailable storage` (not-open and read-failed) |
| D3/T1 / Task 54 13/19 / reading 129/158: active only, one profile-local read, one authoritative count and page; no second store, DB handle, read scope or write | `createLibraryService`, `selectCourses`; snapshot ownership stays in 01 | `projects only active courses from one snapshot with canonical defaults`; 01's `reads profile authority and preserves unreadable rows without loading step texts` |
| D3/D4 / Task 54 19–20 / LIB-30/41 / PASS-04–06/12: AND the local typed section/activity/title predicates only; section comes from the score threshold (including equality), activity from exact nullness | `selectCourses`, G1 `sectionFor` | `combines only the requested title, section and activity filters`; 01's `uses score $score and threshold rather than $progressPercent% progress for the section` |
| D3 / LIB-31 / conventions 341: trim search edges, preserve inner spaces, blank means no filter, NFC and locale-independent case with `ё`/`е` equal; `%`, `*`, `.` literal | `listCourses`, `foldTitle`, `selectCourses` | `combines only the requested title, section and activity filters` (normalized title and query, each punctuation mark, spaces, blank and description exclusion) |
| D3 / reading 114 / shared mechanisms: at most 200 code points after trimming; measure before normalization; no truncation or `empty` issue | `validateBounds`, `exceedsCharacterLimit` in `input-limits.ts` | `allows 200 Unicode code points in a title query after trimming`; `rejects invalid typed values before reading: all fields together` |
| D3 / reading 139–144 / LIB-34–35: library order groups only when no section is supplied, sorts by the newer of creation and last activity, then uses canonical course ID ascending | `orderCourses` | `orders the library by section, then latest of creation and activity, then courseId`; `combines only the requested title, section and activity filters` |
| D3 / LIB-41 / conventions 338–339: activity sort never groups, uses descending last activity, null last (including null ties), then canonical course ID ascending | `orderCourses` | `orders by actual activity with null last and no section grouping` |
| D3 / LIB-36/39–40/44: default offset/limit 0/5, inclusive limits 1–50, filtered total before pagination, exact offset in range and canonical last/empty page otherwise, correct `hasMore` | constants, `pageOffset`, `listCourses` | `projects only active courses from one snapshot with canonical defaults`; `preserves an in-range offset and reports that more results follow`; `reopens the last valid page when the eleventh course leaves the library`; `returns offset zero and the exact unreadable rows when there are no matches` |
| D3 / COURSE-101 / LIB-25 / reading 175: preserve damaged and newer entries with their known or null title, independent of filters, order and count on every page, including empty filtered results | separate `unreadable` from snapshot after selection | `combines only the requested title, section and activity filters`; `reopens the last valid page when the eleventh course leaves the library`; `returns offset zero and the exact unreadable rows when there are no matches` |
| D4 / reading 163–173 / D10 / Task 54 19–20: reuse projection after filtering and paging; no course contents, synthetic activity/lesson or new generalized query mechanism | page item mapping to G1 `projectCourseListItem`; local typed functions in `library/service.ts` | `projects only active courses from one snapshot with canonical defaults`; 01's `reads profile authority and preserves unreadable rows without loading step texts` |
