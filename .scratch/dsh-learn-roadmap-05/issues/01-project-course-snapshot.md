# 01: Project the readable course snapshot

**What to build:** On the existing native store, a library reader gets one current-profile snapshot with usable course facts and separately identified unreadable courses. It can calculate the list's course summaries without loading the texts or their files.

**Blocked by:** None (can start immediately after plan approval).

**Group:** 1

**Status:** claimed

## Inputs

- [Spec D1, D3–D5 and T1](../spec.md#implementation-decisions) (48, 52–56, 80); [list contract](../../../docs/contracts/reading.md#listcourses) (129–144, 158–175); [course list types](../../../docs/contracts/entities/course.md#courselistitem) (606–665, 689–699); [PASS](../../../docs/business-logic/attempts-scores-progress.md#порог-и-формальное-прохождение) (187–190). Rules LIB-01–03/14–17/40/46–48/51–54 and COURSE-101.
- [Task 54 register](../../dsh-learn-roadmap-54/map.md#adaptation-register) (58–65, 68–70), [19](../../dsh-learn-roadmap-54/issues/19-track-filtering-and-listing.md#dsh-learn-adaptation) and [20](../../dsh-learn-roadmap-54/issues/20-track-specification-predicates.md#dsh-learn-adaptation) (13–19 each). [Architecture worked example](../../../docs/ARCHITECTURE.md#worked-example-listcourses) (baseline 81–97; see approved handoff).
- Existing [course public module](../../../packages/learn/src/host/library/index.ts) (1–13), [record reader](../../../packages/learn/src/host/storage/record-reader.ts) (14–59), [native domain](../../../packages/learn/src/host/storage/native-domain.ts) (22–37), [Task 60 authority](../../../packages/learn/src/host/authoring/storage/authored-course-authority.ts) (54–65) and [temporary-profile seam](../../../tests/integration/host-service.test.ts) (801–849).

**Design:** No new screen. Provides data for `LIB-LIST` rows and cards (09); diagnostic storage is 05.

**Expected changes:** `packages/learn/src/host/library/{index.ts,model.ts,storage/course-list.ts}` and library projection and temporary-store tests under `tests/host/library/` and `tests/integration/library/`. Reuse the existing authority and record classifiers; touch their public feature interfaces only if needed for real reads. Do not edit the Host composition in this slice. Forecast: about 25 KB of bounded docs, 7 existing code inputs, 270–300 changed lines in about 5–6 files.

**Test seam:** Typed projection values for score/progress boundaries and one native temporary-profile snapshot path including damaged/newer inputs. No separate DB, route, unsafe record repair or course-content file reads.

## Acceptance criteria

- [ ] An isolated profile read returns only that profile's authoritative course facts, not staged plan/composition changes or another profile's records. Supply the record state to the feature service so 04 can exclude drafts and deleting courses from the public list. An unavailable snapshot is a typed failure, not an empty library.
- [ ] A damaged or newer course record is preserved and represented separately with the contract's problem and a title only when proven. Healthy courses remain usable.
- [ ] From the same snapshot, the projection derives plan/prepared counts and maxima and exposes separate points, materials progress and threshold result. Typed examples below, at and above threshold put courses in the correct section regardless of percentage. No synthetic scores, activity or lesson are returned for unstudied authored samples.
- [ ] The feature passes the typed snapshot facts needed by 04, without a Gateway DTO or native handle in the service. Build full list items only after selection; no text/media read for a page. 05 supplies the diagnostic fact to this projection rather than starting diagnosis.

## Comments

- 2026-12-26 — Implemented the snapshot and selected-item projection. The library adapter consumes the existing plan and composition record contracts by injection; Host wiring belongs to the later operation adapter. Row fields needed only after selection are projected separately. No file link is manufactured before the authenticated file route (Task 08); the snapshot preserves the icon ID.

| Rule | Code | Named test |
| --- | --- | --- |
| D1, LIB-01–03/46, Task 54 13/19/21: use one current profile's recovered native store, without a workspace-based scope, second store, cached result or transport dependency | `bindCourseListSnapshot`, `capture` in `storage/course-list.ts`; existing readiness and recovery owner unchanged | `reads profile authority and preserves unreadable rows without loading step texts` (different profile, repeat read) |
| D1/D3, Task 60 deciding `CourseRecord`: only the exact current plan and composition pointers; validate their keys, course ownership and module membership; keep a retained earlier composition but not one from a staged future plan | `readModules`; the public `readPlanVersion` and `readModuleComposition` share owning storage's exact keys and classifiers with authored readback | `reads profile authority and preserves unreadable rows without loading step texts` (staged alternatives, retained composition, future and unplanned pointers); authored readback rejects `only a later composition` |
| D3, `listCourses` 129/158–175, Task 54 19/20, LIB-40: supply both active and nonactive state facts plus a separate unreadable collection for the page service; no filters, order or count in storage | `capture`, `CourseListRead`, `CourseListFacts`; ticket 04 owns actual filtering, ordering, `total` and paging | `reads profile authority and preserves unreadable rows without loading step texts` (typed active/draft/deleting facts and separate unreadable entries) |
| D1/T1, Task 54 08: absent native store and failed read are typed failures, not empty or partial success | `bindCourseListSnapshot` | `reports an unavailable snapshot instead of an empty or partial library` |
| COURSE-101, `UnreadableCourse`, persistence 89–94, Task 54 08/12/15: preserve damaged and newer rows; report only metadata; a title comes from the strictly readable course row, not untrusted dependent data | `capture`, `readModules`, `bindCourseRecords`, existing version/owner classifier | `reads profile authority and preserves unreadable rows without loading step texts` (damaged, newer, unknown key, foreign owner, missing plan and unreadable composition; rows unchanged) |
| [COURSE-02](../../../docs/business-logic/course-structure.md#правила-состав-и-границы) / [COURSE-101](../../../docs/business-logic/course-structure.md#правила-хранение), [persistence invariants](../../../docs/contracts/entities/persistence.md#курс-и-содержание): repeated lesson or step identities across current compositions make just that course damaged, with no inflated counts or repair | `prepareCounts`, `readModules`, `capture` | `marks a course with a repeated lessonId across current compositions as damaged`; `marks a course with a repeated stepId across current compositions as damaged` |
| D3/D4, `CourseListItem`, `CourseCounts`, `CourseMetrics`: derive prepared module/lesson/step counts, total and prepared maxima, and threshold reachability from the current plan and compositions; use authoritative course threshold | `readModules`, `projectCourseListItem` | `reads profile authority and preserves unreadable rows without loading step texts` (2 plan modules; 1 prepared, 2 lessons, 3 steps; 18/6 maxima, threshold 7 despite a different plan snapshot threshold) |
| D4, LIB-14–17/47–48/51–54, PASS-04–06/12: independent points, progress and threshold result including equality; earned pass can be lost; 100% material alone does not pass | `sectionFor`, `projectCourseListItem`; status captions belong to ticket 09 | `uses score $score and threshold rather than $progressPercent% progress for the section`; `recomputes a lost pass without resetting points or material progress` |
| D4, `listCourses` 163–171: unstudied authored courses have zero score/progress and no fabricated activity/lesson; passing with unfinished material does not disable continuation | `capture`, `projectCourseListItem` | `reads profile authority and preserves unreadable rows without loading step texts`; `uses score $score and threshold rather than $progressPercent% progress for the section` |
| D3/D5, Architecture `listCourses` example and Task 54 13/19: item projection is pure, accepts the diagnostic fact, never opens content or starts diagnosis; diagnostics storage belongs to ticket 05 | `projectCourseListItem`, `bindCourseListSnapshot`; the owning metadata reads do not access content tables | `uses supplied diagnostic wait without starting study or hiding the course`; `reads profile authority and preserves unreadable rows without loading step texts` (observes no `step_contents` or `course_files` table access) |

- 2026-12-26 — Corrected the review findings: the snapshot injects Authoring's and Reading's synchronous authority reads instead of their storage contracts. The new duplicate-identity cases use a typed store substitute and failed before the fix. The existing native snapshot seam now observes table access on the successful summary path. Authored readback still owns its full-text behavior; Host wiring remains with the operation ticket.
