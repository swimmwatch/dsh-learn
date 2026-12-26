# 04: Keep About current and recover from read failures

**What to build:** The open About page distinguishes loading, retryable and non-retryable failures, refreshes on confirmed changes without losing the last good view, and returns to a refreshed library if the course disappears.

**Blocked by:** [02 — Read the confirmed course and show its summary](02-read-confirmed-summary.md).

**Group:** 3 (parallel with 03)

**Status:** ready-for-agent

## Inputs

- [Spec D4–D5 and AC8–AC9](../spec.md#implementation-decisions) (51–62, 79–80); [Task transitions and read events](../../dsh-learn-roadmap/issues/06-course-about.md#business-logic) (59–81, 102–118) and [`getCourse` states](../../../docs/contracts/reading.md#состояния-страницы-о-курсе) (297–319); COURSE-101, LIB-43, NAV-46. [Shared error codes](../../../docs/contracts/conventions.md#общие-коды) (207–220) separate retryable store failures from unreadable required content. [PRD §11](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (scenarios 10 and 13; 438–441).
- [`watchChanges` contract](../../../docs/contracts/reading.md#watchchanges) (19–57), [window/copy rules and topics](../../../docs/contracts/conventions.md#панель-копии-вкладки-и-окно) (550–585, 617–627), [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление) (5–11) and [Shared mechanisms](../../../docs/ARCHITECTURE.md#shared-mechanisms) (70–83, 115–123): delivery after the deciding write is acknowledged and the queue scope releases. Topic metadata invalidates a read; it is not content.
- [Existing adapter](../../../packages/learn/src/client/watch-changes.ts#L59-L86) currently drops ordinary course identity and the `preparation` topic from list notifications; preserve the identity needed by About without changing existing list behavior. [Window and visibility](../../../packages/learn/src/client/library/window.ts#L129-L219) and [read identity](../../../packages/learn/src/client/library/window.ts#L258-L311) own replay acceptance, visibility and coalescing with the actual read from 02. Do not reopen an unrelated course or add a new subscriber per copy.

## LIB-ABOUT design

Loading and error variants only. Refresh failure and unusable-record treatment reuse the error area without copying the first-load placeholder; they have no separate board. Paths relative to the [capture root](../../dsh-learn-roadmap/screens.md#where-the-designs-are).

| State | Board ID | Snapshot path |
| --- | --- | --- |
| `Loading / about / 300 / page1` | `f66d7d1d-7e5f-802a-8008-f3095a3fd23a` | `V300-11/f66d7d1d-7e5f-802a-8008-f3095a3fd23a.png` |
| `02 Errors / Error / about / description / 300 / Full content` | `cce83b1c-a731-8066-8008-f1042ed81b6e` | `V300-03/cce83b1c-a731-8066-8008-f1042ed81b6e.png` |
| `Loading / about / 480 / page1` | `f66d7d1d-7e5f-802a-8008-f30a5755283b` | `V480-05/f66d7d1d-7e5f-802a-8008-f30a5755283b.png` |
| `02 Errors / Error / about / description / 480 / Full content` | `6355b972-e08b-8059-8008-f104ef885094` | `V480-03/6355b972-e08b-8059-8008-f104ef885094.png` |
| `Loading / about / 640 / page1` | `f66d7d1d-7e5f-802a-8008-f30b265b4dc2` | `V640-14/f66d7d1d-7e5f-802a-8008-f30b265b4dc2.png` |
| `02 Errors / Error / about / description / 640 / Full content` | `6355b972-e08b-8059-8008-f1051e8c6797` | `V640-03/6355b972-e08b-8059-8008-f1051e8c6797.png` |
| `Loading / about / 1440 / page1` | `bb65c48f-7d07-8089-8008-f30e7f45a928` | No capture. [Indexed](../../design-preparation-2026-11-17/handoff-state-index.json#L86101-L86108): use the wide header and nearest captured skeleton, no pixel claim. |
| `02 Errors / Error / about / description / 1440 / Full content` | `f8154918-27cf-80ee-8008-f1980f3efd14` | `V1440-03/f8154918-27cf-80ee-8008-f1980f3efd14.png` |

**Expected changes:** `packages/learn/src/client/{watch-changes.ts,panel.tsx,locale.ts,library/window.ts,library/about-page.tsx,library/about-state-copy.ts}` and `tests/client/library/about-read-states.test.tsx` (planned); reuse existing watch tests rather than add another native run. Read but do not edit `library/about-content.tsx` or `library/about-content-copy.ts`, the safe renderer, or 03's tests. Reuse 02's summary output for matching-row fallback. State copy is scoped to the existing namespace. Use Button, StateDot and existing theme roles as applicable; own only the missing About skeleton/state composition. Forecast: about 27–36 KB of document inputs, 7–9 code inputs and 270–350 changed lines in about 7–8 files.

**Test seam and failure owners:** At `apply(ctx)`, deliver controlled replies and typed events into the mounted window through the existing adapters. Wrong topic, lost identity, or broken `opened` acceptance → `packages/learn/src/client/watch-changes.ts`; wrong stale filtering, duplicate reads, removal/visibility, or wrong retry ID → `packages/learn/src/client/library/window.ts`; wrong shell fallback, error text/Retry, or summary retention → `packages/learn/src/client/library/about-page.tsx` or `packages/learn/src/client/library/about-state-copy.ts`. Continue using Task 05's composed change-stream seam; do not retest a native carrier or open a second stream.

## Acceptance criteria

- [ ] One initial read shows one skeleton over visible copies with known header and available tabs. Without a row use the known course header, never another course's data. Equivalent reads coalesce and chat/resize alone does not reread or reset the course.
- [ ] A first retryable failure keeps the matching row summary if present and offers «Повторить загрузку» for the same course. A retryable refresh failure keeps the last successful content; a damaged/newer required record instead reports unavailable content without Retry and with update guidance for `record-newer`.
- [ ] Matching `course`, `preparation`, `progress`, `lessons-opened` and fresh `opened` reread confirmed data. Resumed opening follows replay; unrelated events leave About alone. Preserve the last good read during refresh, ignore stale intent and smaller numbers, and accept a current equal-number reply with updated facts. Do not treat unknown topics as a refresh.
- [ ] When all copies/page are hidden, retain the cursor, defer stale reads and refresh once when shown again. Hiding one copy does not stop another visible copy. Independent windows keep independent course choices.
- [ ] `course-removed`, `course-not-found` or `course-deleting` leave About, show the appropriate LIB-43 notice and reread the saved library view/query and last valid page. No retry or late reply reopens a removed course or focuses its missing control; no writes occur.
