# 03: Show real course activity

**What to build:** The learner sees up to two genuinely recent courses in «Моё обучение», with the lesson of the saved place and confirmed step counts or a next-lesson caption. The list sorts by actual activity, the card's caption does not change Continue's target, and late cards do not move the list or pager.

**Blocked by:** [02 — Continue to the confirmed target](02-continue-to-confirmed-target.md) (reuse its published target facts for the card when a saved step was removed).

**Status:** ready-for-agent

## Inputs and states

- [Spec D2, T1 and T4](../spec.md#L63-L67), [witnesses](../spec.md#L121-L127), [list contract](../../../docs/contracts/reading.md#L119-L173), [CurrentLesson](../../../docs/contracts/entities/course.md#L627-L638) and [LIB-34/41](../../../docs/business-logic/library-and-navigation.md#L129-L136). Use the [library snapshot](../../../packages/learn/src/host/library/storage/course-list.ts#L217-L276), [confirmed progress reader](../../../packages/learn/src/host/reading/storage/program-snapshot.ts#L29-L72) and [existing recent card](../../../packages/learn/src/client/library/course-items.tsx#L167-L196). Do not calculate progress a second way or issue another full program request per row.
- **`LIB-PRIMARY` (`LIST-MY-1`, `LIST-ALL-1`), `LIB-ELIGIBILITY`, C-13**: exact [IDs and original paths](../map.md#existing-state-ids-and-original-paths). Keep separate totals/points and a muted solid track, the existing recent card area, «Прохожу сейчас» and the upper pager. Only the current/next line, native facts and stable area are this slice; no scoring, threshold or pagination rewrite.

## Expected file writes

- `packages/learn/src/host/library/storage/course-list.ts`, `packages/learn/src/host/library/model.ts`; `packages/learn/src/host/reading/storage/program-snapshot.ts` only its bound study-facts projection consumed by Library. Keep the existing Host binding call and reuse 02's resolver/public Reading seam with the same captured publication. No editing `host/index.ts`, RPC/types, common storage or window/event code during G3.
- Preserve the rendered `packages/learn/src/client/library/course-items.tsx` supplied by 02. If an owned caption or area needs wiring, limit it to that component or `packages/learn/src/client/library/course-items-style.ts` (03 only, not the shared panel/window).
- `tests/host/library/course-list-projection.test.ts`, `tests/integration/library/course-list-snapshot.test.ts` and one affected consumer case in `tests/client/library/list-states.test.tsx`. Target ≈200–270 lines. If the confirmed read cannot be wired without 04's shared files, stop and replan before editing.

## Acceptance criteria

- [ ] `lastActivityAt` is the recorded server opening time and `hasActivity` is exactly non-null activity. Stable orders keep the `courseId` tie-break, in-progress before passed in All, and `max(createdAt, lastActivityAt)` for the library and descending actual activity for recent cards. At most two in-progress cards; both stay in the list. Draft/deleting/unreadable course handling stays unchanged.
- [ ] Confirmed `currentLesson` is the lesson of the saved step or the fallback lesson from 02. There is no lesson line when no step was opened or the target is the program. Show correct completed/total steps, or «Следующий урок: …» only for a completed current lesson with a later prepared lesson. Continue still goes to its exact target.
- [ ] One late genuine or held activity read does not shift pager/list anchors or steal focus. Existing row/card order, material track and separate points remain. Confirmed facts, not synthetic runtime defaults or a second score calculation, drive the values.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| POS-14, LIB-34/41 / T1; `host/library/model.ts` and snapshot | Native snapshot supplies actual differing `openedAt`, fixed lesson counts and prepared successor. Model cases use independent ties/nulls, filters and section/order expectations. Reuse the exact marks/weighted-progress evidence from 11/89. |
| D2/D7 / T4; recent area and `course-items.tsx` | Existing mounted list test with a held awaited card response and unchanged query, list, pager and focus. Assert visible copy and retained positions, not internal layout implementation. Native live geometry remains T5. |

## Comments

- Planned only. May run in G3 with 04 strictly within the disjoint file set named in the map.
