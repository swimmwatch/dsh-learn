# 03: Explain panel availability once in chat

**What to build:** Tell the learner whether Better Sidebar is missing or untried without changing the course-list data, blocking onboarding or suggesting any stored work was lost.

**Blocked by:** [01](01-guard-generation-promotion.md) (shared Host entry handoff only).

**Status:** resolved

**Screens, design state IDs and boards:** None. Observable compatibility states: absent/disabled/broken, unchecked, supported, unknown. No panel changes.

## Inputs

- [Spec D5, trace and tests](../spec.md#d5-agent-delivery-and-panel-information), 77–91, 93–99; [Task Scope and Testing](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#scope), 35–37, 67–68, 166.
- [AGENT-32](../../../docs/business-logic/plan-and-modules.md#правила-agent), 575–578; [answer frame and notice contract](../../../docs/contracts/tools.md#когда-нет-панели), 143–181; [platform](../../dsh-learn-roadmap/map.md#panel-platform), 37–48.
- Code inputs: `host/sidebar-availability.ts:1–55`, `host/library/tools/course-tool-answer.ts:6–25,49–69,136–151,194–224`, `host/library/tools/register-course-tools.ts:189–225`, `host/index.ts:377–485`; prior art `tests/integration/library/sidebar-availability.test.ts:48–57` and existing mounted tool fixture.

## Expected changes and tests

- `host/library/tools/course-tool-answer.ts`, `host/library/tools/register-course-tools.ts`, `host/index.ts`, `host/library/tools/course-sidebar-notice.ts` if a separate owner is needed. Use the existing scoped adapter, not a second bundle lookup or durable chat marker. Hand off these native registration/answer paths to 07 after integration.
- `tests/host/library/course-tool-answer.test.ts` for limit/framing and `tests/integration/course-sidebar-notice.test.ts` in the existing mounted seam. Use the one normal native availability-adapter case for Learn's own filter and interpretation; reuse already available equivalent evidence and substitute the remaining bundle and timing cases. A bad call/scope changes the registration or Host binding; wrong warning or budget changes `course-sidebar-notice.ts` or `course-tool-answer.ts`. Estimate: 10–16 KB of documents, 6 code inputs; 180–260 lines across 5–6 files.

## Acceptance criteria

- [ ] Missing/disabled/broken Better Sidebar says there is no learning panel. Untried does not say it is absent and names `0.36.0` as checked. Both preserve courses, chat and exercises; only a plain numeric discovered version enters trusted text, otherwise `another version`.
- [ ] Emit the notice only in the first eligible successful list line of an ordinary chat, within the full frame limit; leave `answer`, paging/data and `more` unchanged. Delegated chats do not get the notice.
- [ ] Retain the first known result in memory per chat, including supported `0.36.0` (no warning). Unknown neither fails nor holds the list and may retry. A second chat is independent; on restart the line may return and 12 handles learner-facing repetition with existing history.

## Comments

### Implementation self-check (2026-12-28 UTC)

`course-sidebar-notice.test.ts` uses the existing native store and mounted tools fixture seams with controlled inventory. `course-tool-answer.test.ts` uses the existing frame and continuation seam. The adapter's [one normal Plugin Manager lookup](../../dsh-learn-roadmap-05/issues/02-read-sidebar-availability.md#comments) is prior evidence, not a new activation or vendor check.

| Rule | Code | Test or existing evidence |
| --- | --- | --- |
| D5; Task scope/testing and first criterion: reuse the exact named inventory; missing, disabled and broken all mean no learning panel. Say what is kept. | `host/index.ts` shares one scoped reader with the existing Host service; `sidebar-availability.ts` interprets the named row; `course-sidebar-notice.ts` supplies the exact text. | Mounted absent-panel case; disabled and broken cases in the inventory timing test; Task 05 normal native filter receipt. |
| AGENT-32, platform, notice contract and first criterion: an untried version may work, names the checked version, does not claim the panel is missing or inspect the tab. Only a three-part numeric version may enter trusted text. | `course-sidebar-notice.ts`: `noticeFor` uses the adapter's checked version constant and substitutes `another version` for untrusted or oversized labels. | Mounted untried-version case: numeric, prerelease, instruction-like and oversized labels. |
| D5, answer frame and second criterion: the notice is in the first Learn-owned line, before the data marker; no answer field. Count the whole 40,000-character frame; preserve data, paging and complete continuation. No notice in `more`. | `course-tool-answer.ts`: `list`, `outcome`, `#split`; only the noticed first frame spends notice space. `more` retains its existing budget. | Mounted comparison of noticed and delegated `answer`; `fits a first-line notice into an already near-full list frame and continues all original data`; existing list offset and snapshot cases. |
| D5, AGENT-32, Task testing and criteria 2–3: only the first eligible successful list result in an ordinary chat, including a supported result that stays silent; another chat is independent. A failed list does not consume the notice; delegated lists do not get it. | `register-course-tools.ts`: list dispatch and post-read abort guard; `course-sidebar-notice.ts`: mount-local `probe`/`take`. | Mounted absent-panel and timing cases: repeat, second and delegated chat, failed list followed by success, supported then broken inventory in the same chat. |
| D5, notice contract and criterion 3: unknown does not fail or hold the list, can retry; a late known result is available for a later successful list. | `course-sidebar-notice.ts`: observe inventory alongside the list, clear unknown observations; `sidebar-availability.ts`: the existing unknown/refusal mapping. | Mounted timing case: deferred result, lookup rejection and nameless version followed by confirmation; existing Task 05 optional-service evidence. |
| D5 and criterion 3: a restart may return the notice because its memory belongs only to one mount; no persisted marker or new public transport. Learner-history suppression and LIB-58 directions belong to 12. | The mount-local map in `course-sidebar-notice.ts` is created only by `registerCourseTools`; the Host reader remains in-process. | Independent mounted fixtures and Task 05 no-Remote assertion; restart behavior follows the in-memory ownership. No live restart or skill/history test in 03. |
| D5 trace/platform: no new panel screen, control, route, state or auto-opening. | Change limited to Host adapter and tool framing. | Source scope and source-folder check; no design boards applicable. |

Receipts: `.local/task-runs/dsh-learn-roadmap-14/03/` in the ticket worktree. Expected red: `red-first-line`, `red-untried`, `red-first-fragment`. The first mounted fixture attempts omitted the caller from the synthetic live registry, and the initial frame specimen was not near-full; both fixtures were corrected before recording the targeted red. `ticket-tests` passed 21/21; `focused-coverage` passed 19/19 with 100% branches for both answer/notice owners. Targeted ESLint initially reported JSDoc and optional-chain errors; `lint` and `format-check` passed after correction. Final `typecheck` and declaration `build` passed. The adapter subset passed 12 with the optional native anchor case skipped; its existing normal native evidence is linked above.

The full Group 2 check and one review remain deferred until 04 is integrated after the DSL-87 merge and Dot handoff. No stand, browser, model, profile action or activation rerun. Status stays `ready-for-agent`; the shared registry/answer/Host paths pass to 07 only after integration.

- 2026-12-28 UTC — Resolved with group 2. Original implementation `4f2deca47dd03ba503a95db08c786cf01802e7b0` was merged unchanged. Both review axes found no open 03 issue: the complete notice fits within the existing frame budget, continuation preserves the complete result and existing offset/cursor semantics, and unnotified responses and `more` keep their normal path. No second focused 03 run or live check was added. The [group gate and archive](../map.md#group-2-outcome) passed on the checked integration head; 07 inherits the shared registry, answer and Host paths.
