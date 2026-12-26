# 01: Project the readable course snapshot

**What to build:** On the existing native store, a library reader gets one current-profile snapshot with usable course facts and separately identified unreadable courses. It can calculate the list's course summaries without loading the texts or their files.

**Blocked by:** None (can start immediately after plan approval).

**Group:** 1

**Status:** ready-for-agent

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
