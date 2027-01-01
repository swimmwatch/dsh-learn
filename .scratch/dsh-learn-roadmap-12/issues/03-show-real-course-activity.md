# 03: Show real course activity

**What to build:** The learner sees up to two genuinely recent courses in «Моё обучение», with the lesson of the saved place and confirmed step counts or a next-lesson caption. The list sorts by actual activity, the card's caption does not change Continue's target, and late cards do not move the list or pager.

**Blocked by:** [02 — Continue to the confirmed target](02-continue-to-confirmed-target.md) (reuse its published target facts for the card when a saved step was removed).

**Status:** resolved

## Inputs and states

- [Spec D2, T1 and T4](../spec.md#L63-L67), [witnesses](../spec.md#L121-L127), [list contract](../../../docs/contracts/reading.md#L119-L173), [CurrentLesson](../../../docs/contracts/entities/course.md#L627-L638) and [LIB-34/41](../../../docs/business-logic/library-and-navigation.md#L129-L136). Use the [library snapshot](../../../packages/learn/src/host/library/storage/course-list.ts#L217-L276), [confirmed progress reader](../../../packages/learn/src/host/reading/storage/program-snapshot.ts#L29-L72) and [existing recent card](../../../packages/learn/src/client/library/course-items.tsx#L167-L196). Do not calculate progress a second way or issue another full program request per row.
- **`LIB-PRIMARY` (`LIST-MY-1`, `LIST-ALL-1`), `LIB-ELIGIBILITY`, C-13**: exact [IDs and original paths](../map.md#existing-state-ids-and-original-paths). Keep separate totals/points and a muted solid track, the existing recent card area, «Прохожу сейчас» and the upper pager. Only the current/next line, native facts and stable area are this slice; no scoring, threshold or pagination rewrite.

## Expected file writes

- `packages/learn/src/host/library/storage/course-list.ts`, `packages/learn/src/host/library/model.ts`; `packages/learn/src/host/reading/storage/program-snapshot.ts` only its bound study-facts projection consumed by Library. Keep the existing Host binding call and reuse 02's resolver/public Reading seam with the same captured publication. No editing `host/index.ts`, RPC/types, common storage or window/event code during G3.
- Preserve the rendered `packages/learn/src/client/library/course-items.tsx` supplied by 02. If an owned caption or area needs wiring, limit it to that component or `packages/learn/src/client/library/course-items-style.ts` (03 only, not the shared panel/window).
- `tests/host/library/course-list-projection.test.ts`, `tests/integration/library/course-list-snapshot.test.ts` and one affected consumer case in `tests/client/library/list-states.test.tsx`. Target ≈200–270 lines. If the confirmed read cannot be wired without 04's shared files, stop and replan before editing.

## Acceptance criteria

- [x] `lastActivityAt` is the recorded server opening time and `hasActivity` is exactly non-null activity. Stable orders keep the `courseId` tie-break, in-progress before passed in All, and `max(createdAt, lastActivityAt)` for the library and descending actual activity for recent cards. At most two in-progress cards; both stay in the list. Draft/deleting/unreadable course handling stays unchanged.
- [x] Confirmed `currentLesson` is the lesson of the saved step or the fallback lesson from 02. There is no lesson line when no step was opened or the target is the program. Show correct completed/total steps, or «Следующий урок: …» only for a completed current lesson with a later prepared lesson. Continue still goes to its exact target.
- [x] One late genuine or held activity read does not shift pager/list anchors or steal focus. Existing row/card order, material track and separate points remain. Confirmed facts, not synthetic runtime defaults or a second score calculation, drive the values.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| POS-14, LIB-34/41 / T1; `host/library/model.ts` and snapshot | Native snapshot supplies actual differing `openedAt`, fixed lesson counts and prepared successor. Model cases use independent ties/nulls, filters and section/order expectations. Reuse the exact marks/weighted-progress evidence from 11/89. |
| D2/D7 / T4; recent area and `course-items.tsx` | Existing mounted list test with a held awaited card response and unchanged query, list, pager and focus. Assert visible copy and retained positions, not internal layout implementation. Native live geometry remains T5. |

## Comments

- Planned only. May run in G3 with 04 strictly within the disjoint file set named in the map.

### G3/03 implementation self-check — 2026-12-30

Base `0313603cdf9559bc216c4a5d33bbca106eb8a02d`, with main `6e768778237332b002b53be9e52ad3632b7439da` as ancestor. Verified the original ticket blob `1f1d9c3c7192c7fb26141751a3dd8533166b8e6b` and approved specification blob `7f7f3e8031800a843e455ea4099fdfedbc801e46`. The checked candidate is this commit's production and test sources. The coordinator approved one narrow write-set exception: `host/reading/storage/step-snapshot.ts` shares its synchronous place reader and strict history proof with the existing bound study reader. Its public Continue read previously recaptured course, diagnosis and publication and returned no `openedAt`; Library now passes its already classified course, diagnostic and modules to the same resolver without another request or publication read. The pinned native domain exposes writes only after durability and refuses readable state on a native unknown outcome; no new place ledger, event or write path is used.

| Rule | Owner if it fails | Smallest observable evidence |
| --- | --- | --- |
| D2, T1, reading list contract: exact server `openedAt`; marks alone are not activity; `hasActivity` iff non-null. | `host/library/storage/course-list.ts`, `host/reading/storage/program-snapshot.ts` | `course-list-snapshot.test.ts`: the existing paired native case first observes null activity despite confirmed marks, then a different stored time in the real recent query. The history case reads two successive exact times; a newer occupied slot is diagnosed, preserved and does not count as activity. Existing `list-courses.test.ts` exercises both activity filters. |
| LIB-34/41: section, `max(createdAt, lastActivityAt)`, descending actual activity, ID ties, recent limit and no removal from the main list. Retain search, pages, draft/deleting/unreadable semantics. | `host/library/storage/course-list.ts` and unchanged `host/library/service.ts` | The existing list-service ordering/filtering/paging cases use independent nulls/ties and section results. Native snapshot cases cover scoped pending deletion, damaged/newer/foreign course records and unavailable selected marks. Mounted `two delayed activity cards…` asserts the exact limit/section/sort request, both titles in recent order and both also in the ordinary five-row list without an extra request. |
| POS-14/18, CurrentLesson and T1: use the saved/fallback lesson and its exact counts, show the first strictly later prepared title only when complete; program/no place has no lesson. Do not change Continue on a next caption or guess across damaged history. | `host/reading/storage/step-snapshot.ts`, `host/reading/storage/program-snapshot.ts`, `host/library/model.ts` | Native `projects the proved fallback lesson…` uses a removed step, the last published old composition, a skipped unprepared module and an earlier lesson; it proves the exact fallback Continue step despite the successor title. The complete final lesson has no successor; the planned-but-unprepared target, diagnostic wait and broken history preserve the time but omit the line (Continue still refuses the damaged ancestry). The paired native case checks partial counts with no successor and reuses the already proven weighted-progress/mark path. The model case independently checks that the projected caption is not a score, progress or eligibility rule. |
| D2/T1: no extra program request, second mark pass, score, or mutation. | `host/library/storage/course-list.ts`, `host/reading/storage/program-snapshot.ts` | The ordinary native projection checks one plan read, no addressed course reread, one lookup per current mark and unchanged stored marks. Weighted percentages and separate score/maximum assertions are retained; all injected persisted records are test fixtures only. No changes to the scoring calculation, stand or fixtures outside these tests, Host bindings, contracts, Client/window/watch, or published generation. |
| D7/T4: late activity does not replace the controls or move their DOM anchors, steal focus, or display a second wait. | Inherited `client/library/course-items.tsx` and `course-items-style.ts` | The extended mounted delayed reply tests the same recent region, heading, upper pager, list and focused Next control, no search mutation or extra request, plus current title, counts, next caption and separate percentage/points text. The existing mounted filtered-page retry test continues to retain the search field. |

**Originals and mounted comparison.** Viewed the exact eight `LIB-PRIMARY` revision-2350 originals (300/480/640/1440 All and My Learning), the two 640 `LIB-ELIGIBILITY` originals, and the scoped C-13 sheet at the mapped paths. My Learning retains two stacked cards at narrow widths and the existing wide two-card area; course title/icon, current lesson, separate material/points, counts or next line and cell action retain their hierarchy. Both items still appear below «Прохожу сейчас» and its upper pager; for All/eligibility the existing row owns its action/condition and soft card borders, while C-13's separate material scale keeps the muted solid track. The mounted check proves the content and DOM/focus sequence, not computed positions, CSS density, control rendering, theme contrast or a live screenshot pair. No browser, stand or T5 by 03. A warm return to the same My Learning view does not itself force a reread after a place-only save; the fresh `listCourses` observation is the changed scope. No event, polling or new same-window refresh policy was added.

**Focused evidence.** Separate `.stdout`, `.stderr`, `.exit` and LCOV reports are in `.local/task-runs/dsh-learn-roadmap-12/g3-03/`. Commands use `PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`.

- `install`: `pnpm install --frozen-lockfile`, exit 0. `red-activity`: the focused native case failed with an empty recent page despite a stored opening, exit 1; `green-activity` passed, exit 0. `history-first` and `mounted-first` passed. The first `build` failed at callback type width and absent step identity; the typed and final builds passed. First `lint-first` failed only import ordering; `lint-final` passed after sorting. No run was silently replaced.
- `host-final`: 31 passed, exit 0. `mounted-final`: 12 passed, exit 0. `build-final`, `format-final`, `lint-final`, `type-final`, `commit-message` and `diff` exited 0. The scoped coverage run `coverage-final` passed all 31 tests but exited 1 against unchanged whole-file floors (61.76% statements, 53.16% branches, 64.37% lines) because selected test files do not cover the inherited module bodies. `changed-final` verified 42/42 branches and 55/55 instrumented changed production lines hit via LCOV and the source diff, exit 0. No exclusions or thresholds were changed. No aggregate/G1/G2 rerun or visual acceptance was performed.

```bash
host=(tests/host/library/course-list-projection.test.ts tests/host/library/list-courses.test.ts tests/integration/library/course-list-snapshot.test.ts)
pnpm exec vitest run --project node tests/integration/library/course-list-snapshot.test.ts -t 'paired native library'
pnpm exec vitest run --project node tests/integration/library/course-list-snapshot.test.ts -t 'proved fallback lesson'
pnpm exec vitest run --project node "${host[@]}"
pnpm exec vitest run --project client tests/client/library/list-states.test.tsx
# coverage-final adds --coverage, text/LCOV reporters, one --coverage.include for each of the four edited Host files and --coverage.reportsDirectory
pnpm run build
pnpm run typecheck
pnpm exec prettier --check "${changed_ts_tsx[@]}"
pnpm exec eslint --max-warnings 0 "${changed_ts_tsx[@]}"
printf '%s\n' 'feat(library): show confirmed course activity' | pnpm run lint:commit
git diff --check
```

### G3/03 independent review correction

| Rule / owner if it fails | Focused evidence |
| --- | --- |
| D2, T1, POS-14/18, `CurrentLesson` and DRY: the lesson reference and displayed ordinal come from the canonical step location. Counts and next caption still use the same progress calculation. | `host/reading/storage/step-snapshot.ts` uses the previously approved internal seam to pass `locateStep`'s lesson from the captured publication to `program-snapshot.ts`. No extra file beyond that seam, no change to Continue, reads, RPC or events. The paired native activity and fallback cases assert `2.1`, `1.2`, `3.1`, exact counts, a later prepared title, unchanged Continue target and no extra plan/course/mark lookup. |
| D2/D7, T4 and LIB-34/41: keep the caption separate from Continue, no new refresh trigger. | The existing delayed-card mounted case still retains the controls, focus and list/pager DOM anchors. Reuse the earlier ticket evidence for ordering and layout. The agreed warm cache on return to the same My Learning view remains unchanged. |

Base `34a264c1545942e65a2540c3487d2d844813fb09`. Receipts under `.local/task-runs/dsh-learn-roadmap-12/g3-corrections/`: `03-host` (2 tests, exit 0); `03-client` failed to resolve the generated Remote before the local build (exit 1), `03-build` generated it (exit 0), and `03-client-final` passed the mounted delayed activity case (1 test, exit 0). No new visual verification or T5 in this correction.

### G3/03 resolved — 2027-01-01

Standards and Spec rechecked the canonical lesson reference and the final recovery delta. The
caption uses the same captured publication as the resolver; a step target must occur in that
publication, so its redundant fallback was removed without changing the route or visible result.
See the [17-branch audit and passing group receipt](04-restore-course-and-outline.md#g3-resolved--2027-01-01)
on checked `78c3281e85ebe7038cfcea249fca299034564aa8`. The established warm-cache behavior remains;
no standalone live visual acceptance or T5 was performed.

### Final whole-Task review correction — 2027-01-01

| Rule / owner if it fails | Smallest observable evidence |
| --- | --- |
| P1, D2/D7, [place contract](../../../docs/contracts/reading.md#L1033-L1037): ordinary return rereads My Learning without a place event. `client/library/window.ts` marks contents dirty through the existing list/recent invalidation before restoring the retained selection; request qualification, read deduplication and layout/scroll/focus owners are unchanged. | `step-window.test.tsx`, **returning to warm My Learning rereads its rows and recent after a displayed place**: the ready step is rendered and its deferred place ACK is settled. With no change frame, returning requests the exact same row and recent queries once apiece; new row and confirmed lesson caption appear, focus is on My Learning and no additional place write occurs. `list-states.test.tsx` and `about-navigation.test.tsx` retain independent pager, focus, filter and scroll evidence. No score, event or additional read endpoint was added. |

On `04fe85764677b0c966486f42850b311eb6ed7206`, `red-p1-built` exited 1 (only the two warm-up requests, instead of four); `green-p1` exited 0. `red-p1` was an earlier missing-generated-Remote prerequisite failure (exit 1, no tests); `build-prerequisite` resolved it without activation. Final commands, UTC, patch and exit codes are in [07's common correction receipt](07-preserve-draft-across-conflict-and-version.md#final-whole-task-review-corrections--2027-01-01). Prior checks and Status are unchanged.

### Final review P1 follow-up: late place acknowledgement — 2027-01-01

| Rule / owner if it fails | Smallest observable evidence |
| --- | --- |
| D2/D7, [place contract](../../../docs/contracts/reading.md#L1033-L1037): the return is nonblocking, and an exact later confirmation refreshes own list and recent even if return already read both. `client/reading/api.ts` admits only a matching acknowledgement during the window's lifetime; `client/library/window.ts` uses the existing deferred library projection and list revision to fence pre-ACK main/card replies. The current view/query/pager and focus ownership do not change; absent/hidden copies and other routes do not start a place-driven background fetch. | `step-window.test.tsx`, **a late place acknowledgement refreshes only the current library**: all reads settled, older main reply held, and older recent reply held. The return occurs before the acknowledgement; old held values cannot publish, the exact row/recent requests run once after confirmation, focus stays, and only the one displayed-place write occurs. The earlier acknowledgement-before-return case remains unchanged. |
| D2 place retry and refusal: an unknown or mismatched reply does not authorize refresh or retry; known `write-failed` retains its existing guarded single retry. The native write, projection, event stream, and scoring are unchanged. | **late place settlement respects the library boundary** proves no reads or retries for lost, wrong-course, wrong-step and disposed results; the hidden copy's successful acknowledgement reads only after reveal. Existing mounted place refusal and coalescing cases, retained pager/query/scroll cases and the study About refresh sharing the deferred lane still pass. |

Exact parent `b3b3387a97e93a8c157b3b5a80d3139326d0055c`; integrated main `61b7aff4f2fdb6e8c0ae70b974e1c0ae8db21862`; checked source/test patch ID `03667d685915f6ac3eb32a5362df7a54c9887514`. The separate command, UTC, output, exit and LCOV receipts are in `.local/task-runs/dsh-learn-roadmap-12/final-corrections-late-place/`.

- `red` failed all three late-order cases (exit 1): no refresh of settled reads, and old results adopted in both pending lanes. `green` passed those cases plus the original return (4/4, exit 0).
- `mounted`: `pnpm exec vitest run --project client tests/client/step-window.test.tsx tests/client/library/window.test.tsx tests/client/library/list-states.test.tsx tests/client/library/about-navigation.test.tsx`, 167 passed, exit 0. `lcov` passed the same 167 assertions but exited 1 against unchanged floors. `lcov-neighbor` adds `tests/client/mark-studied.test.tsx` for the shared lane and limits V8 to the two changed production owners: 222 passed, exit 1 against the unchanged branch floor (87.09% on that scope). `audit-neighbor`: 22/22 changed and 8/8 neighboring branch arms, exit 0; `lcov-neighbor/lcov.info` retained.
- `typecheck` (Host 99.84%, Client 100%), exact-file `lint` and `format` all exited 0. No specification, status, earlier receipt or other ticket changed; no activation, stand, browser, aggregate or T5.

### Final gate recovery: independently settle the return list — 2027-01-01

| Rule / owner if it fails | Smallest observable evidence |
| --- | --- |
| D2/D7, P1: returning initiates the required fresh library read; a retired step cannot remount material, alter the committed arrival paint or steal focus. The fixture owner is `tests/client/step-material.test.tsx`, **paints the current material after a held read and keeps Next immediate when replies compete**. | The original test compared paint before and after `act` settled the old step promise, but the default mounted list/recent replies also settled inside that `act`. `returnToLearning` dispatches the list read and the list's independent commit clears its arrival marker. The witness now holds both library replies across the stale step, keeps the original assertions, and also checks the same row-list node and heading focus with no step remount. It then settles rows and recent separately, asserts their exact queries and returned titles, and verifies focus and no further paint. The production paths and timers are unchanged. |

Exact parent `0cac2621c78b8ed279e8a02b073c923182b5f2d1`, integrated main `61b7aff4f2fdb6e8c0ae70b974e1c0ae8db21862`; checked test patch ID `2982e9342d5dc692d492198336409032c89208de`. The first locked gate had 3,987 passed, 3 skipped and 1 failure (exit 1, no coverage or offline stage); `final-review/aggregate/{full,return-witness}.*` remained read-only in the Task worktree. Independent `red` reproduced `[]` versus the captured list arrival at line 656 (exit 1); `green` passed the same name-filtered command (1/1, exit 0). `mounted`: `pnpm exec vitest run --project client tests/client/step-material.test.tsx tests/client/step-window.test.tsx tests/client/library/list-states.test.tsx` (08:41:02–08:41:12 UTC), 127 passed, exit 0. Exact commands, UTC, stdout/stderr and status: `.local/task-runs/dsh-learn-roadmap-12/final-corrections-gate-fix/` in the correction worktree. `format-first` reported the unfixed import wrapping before the passing format check. No aggregate, stand, browser, activation or T5 was started here. Spec and Status are unchanged.

`typecheck` (Host 99.84%, Client 100%), scoped `lint`, final `format`, commitlint and `git diff --check` exited 0.
