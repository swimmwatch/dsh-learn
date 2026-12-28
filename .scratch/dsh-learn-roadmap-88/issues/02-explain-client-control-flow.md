# 02: Explain Client control flow

**What to build:** Preserve Client behaviour while making confirmed non-obvious stream, response and state-transition decisions readable to the next maintainer.

**Blocked by:** [01: Baseline the documentation policy](01-baseline-documentation-policy.md).

**Status:** resolved

**Screens, state IDs, boards:** None; this changes implementation readability, not screens. See [spec traceability](../spec.md#prd-and-screen-traceability), lines 63–68.

## Inputs and edit boundary

- [Spec](../spec.md), D2–D4 and existing interface seams, lines 34–36 and 51–52; [Task preparation](../../dsh-learn-roadmap/issues/88-explain-complex-code.md#preparation), lines 78–80; [What to test](../../../AGENTS.md#what-to-test), lines 68–76; 01's Client path/range assignment.
- Starting source candidates and expected edits only for confirmed findings: [change stream](../../../packages/learn/src/client/watch-changes.ts), lines 179–228, and [library window](../../../packages/learn/src/client/library/window.ts), lines 338–364 and 715–733. Record any other bounded Client edit paths from 01 before coding.
- If a source simplification needs a regression adjustment, use [stream opening, cursor and recovery tests](../../../tests/client/library/watch-changes.test.tsx), lines 105–150 and 252–280, or [stale read and About interruption tests](../../../tests/client/library/window.test.tsx), lines 384–444 and 486–532. Expected at most those adjacent test edits and this ticket's outcome. Planning budget: under 12 KB of documents, about 4 code inputs, 150–240 lines across 5 files.

## Acceptance criteria

- [x] Every assigned finding is closed by a clearer flow, a useful explanation, or a specific evidence-backed disposition; do not add comments that repeat names or split work solely for length.
- [x] Preserve opening acceptance and cursor progression, one retry at the handled cursor, stale-result rejection and invalidation/refresh order wherever the touched flow owns them.
- [x] When control flow changes, the relevant owned interface regression passes without rewriting its expected contract. For comments alone, add no application tests.
- [x] Report locations and outcomes against 01 without changing Host/shared source, lint policy or DSL-87's tests.

## Comments

- 2026-12-28 — Resolved 02's comment-only scope. Standards and Spec accepted the checked Client scope and diagnostic ledger; neither required a correction in 02. The 14 proposed exceptions and 4 DSL-79 overlaps are handoff records, not enabled suppressions. The initial check timeout and passing corrected group checks are recorded in the [group 2 handoff](../map.md#group-2-completion-and-handoff).

### 2026-12-27 UTC — Disposition of the original diagnostics

Original coordinates are from the [01 baseline assignment](../map.md#baseline-assignments-for-dot), not the post-edit line numbers. Of 40 diagnostics, 22 are explained, 14 are individually justified exceptions proposed for ticket 06 to reconcile, and 4 are held for DSL-79. No suppression, threshold workaround or behavior change was made. Existing inline explanations, helper bodies, and test expectations remain in place. The additional inline comment at `library/window.ts:715` (`#acceptOpening`, not a finding) distinguishes replay repair from invalidation without changing order.

#### 02-A — Stream cursor and retry

| Original location | Callable | Disposition and evidence |
| --- | --- | --- |
| `packages/learn/src/client/watch-changes.ts:97` | `noticeFor` | Explained: local topic recognition is distinct from cursor progression; unknown topics still consume their ordered delivery. |
| `packages/learn/src/client/watch-changes.ts:152` | `createStream` | Explained: sample the cursor per carrier opening, not per logical stream; retain the local semantic-restart comment. |
| `packages/learn/src/client/watch-changes.ts:179` | `consume` | Explained: validate and accept the opening before reporting readiness; advance the cursor before dispatch, including silent frames. |
| `packages/learn/src/client/watch-changes.ts:205` | `run` | Explained: dispose before replacement so the old logical stream cannot deliver alongside it; retain the one-retry/diagnostic-text explanation. |
| `tests/client/library/watch-changes.test.tsx:13` | `standIn` | Explained: the fake separately controls generations, deliveries and logical stream failure to exercise replay without transport timing. |

#### 02-B — Window navigation and invalidation

| Original location | Callable | Disposition and evidence |
| --- | --- | --- |
| `packages/learn/src/client/library/window.ts:338` | `#loadAbout` | Explained: gates by read identity, closes a confirmed withdrawal before invalidating the list, and preserves local stale-response decisions. |
| `packages/learn/src/client/library/window.ts:545` | `#followNext` | Explained: check a fresh program against the advertised successor; give the initiating copy its focus target before publishing. The separate `#showStep` at `:504–519` is not a finding and is unchanged for DSL-79. |
| `packages/learn/src/client/library/window.ts:777` | `#select` | Explained: compare requests rather than raw controls and preserve a watch failure over a loading transition. |
| `packages/learn/src/client/library/window.ts:838` | `#forgetRemovedCourse` | Explained: only the matching selected route closes, and its reads are cancelled before closure publishes. Keep the existing pager/cache distinction. |
| `packages/learn/src/client/library/window.ts:940` | `#loadProgram` | Explained: a failed outline refresh preserves readable material unless removal is confirmed; correlate carrier evidence for recovery. |
| `packages/learn/src/client/library/window.ts:970` | `#acceptProgram` | Explained: accept only non-regressing revisions, retain a removed target for its notice, and keep the one-shot intent explanation. |
| `packages/learn/src/client/library/window.ts:997` | `#readIfVisible` | Explained: resume the matching empty section's unfinished probe before starting another list read. |
| `packages/learn/src/client/library/window.ts:1082` | `#finish` | Explained: release the active attempt even if its answer is superseded, but publish only the current revision. |
| `tests/client/library/window.test.tsx:29` | `coursePage` | Justified exception: the return is one explicit selected-course literal with a substituted title; the span is independent fixture data, not a workflow. |
| `tests/client/library/window.test.tsx:60` | `fixture` | Explained: document independent document visibility and deliberately late controlled replies through the window seam. |

#### 02-C — Library views and panel composition

| Original location | Callable | Disposition and evidence |
| --- | --- | --- |
| `packages/learn/src/client/library/about-page.tsx:24` | `AboutReadError` | Justified exception: the typed failure maps directly to named message keys and a retryable-only button; the caller owns the read, its summary, and retry. |
| `packages/learn/src/client/library/course-items.tsx:44` | `CourseFacts` | Justified exception: the visible branches read directly from the supplied metrics (`passed`, 100% material progress) and diagnostic flag; JSX copy and markup account for the span. |
| `packages/learn/src/client/library/course-items.tsx:95` | `CourseRow` | Justified exception: one compact layout flag selects heading level, classes and decorative progress; the About action is the same component in both forms. |
| `packages/learn/src/client/library/course-items.tsx:120` | `RecentCard` | Justified exception: displays the supplied lesson, then its already-projected next title or completed/total fields; it derives no lesson order or progress. |
| `packages/learn/src/client/library/list-state.tsx:31` | `ReadyListState` | Explained: a no-match title search must not hide unreadable records or imply confirmed whole-library emptiness. |
| `packages/learn/src/client/library/list-state.tsx:72` | `UnavailableListState` | Explained: only a list failure supports the local retry, and the failed page number identifies what is retried. |
| `packages/learn/src/client/library/views.tsx:59` | `TitleSearch` | Explained: the draft stays local until submit; synchronizing only committed-query changes keeps unrelated updates from erasing it. |
| `packages/learn/src/client/panel.tsx:191` | `coursePane` | Held for DSL-79: this callable composes outline/program pending state and material skeleton at `:193–222`, part of the planned route-specific loading work. |
| `packages/learn/src/client/panel.tsx:277` | `aboutPane` | Held for DSL-79: supplies About's pending/known summary through `aboutReadDisplay` (`:51–66`, consumed at `:279–282`) and binds the Program focus destination at `:283–286`. |

#### 02-D — Reading layout and outline

| Original location | Callable | Disposition and evidence |
| --- | --- | --- |
| `packages/learn/src/client/reading/lesson-frame.tsx:70` | `LessonMarkers` | Justified exception: maps the provided order into buttons; ordinal, current state, kind and completion are explicit in the accessible label, while the icon is decorative. |
| `packages/learn/src/client/reading/outline.tsx:26` | `FailedOutline` | Justified exception: `failure` selects unreadable guidance or a retry button disabled by `pending`; no retry or outline state is maintained here. |
| `packages/learn/src/client/reading/outline.tsx:51` | `OutlineModule` | Justified exception: one local expansion bit drives a disclosure; `expandable` and `foldedCurrent` make the published-lessons and current-module presentation explicit. |
| `packages/learn/src/client/reading/program-page.tsx:34` | `ProgramFailure` | Justified exception: `programErrors`, `unreadableHints`, and a direct `retryable` guard carry the mapping; pending only disables the action. |
| `packages/learn/src/client/reading/program-page.tsx:66` | `ProgramModule` | Justified exception: markup renders prepared lessons and the caller's targeted diagnostic; the preparation scope and diagnostic ownership are documented at `ProgramModules`. |
| `packages/learn/src/client/reading/program-page.tsx:128` | `ProgramModules` | Explained: an entirely unprepared program can still have planned rows, while a diagnostic refusal belongs to the attempted lesson. |

#### 02-E — Reading material, source and retrieval

| Original location | Callable | Disposition and evidence |
| --- | --- | --- |
| `packages/learn/src/client/reading/step-image.tsx:11` | `ImageFigure` | Explained: retain the alternative when no image is available and avoid announcing it twice when loaded; leave the remount/cache comment at retry. |
| `packages/learn/src/client/reading/step-material.tsx:40` | `FailedStep` | Justified exception: the two named refusals directly select preparation/diagnostic guidance and omit retry; the always-available Program action is explicit in the markup. |
| `packages/learn/src/client/reading/step-material.tsx:81` | `NextStep` | Justified exception: renders the already-calculated next intent with one optional accessible description of skipped modules; chooses no next destination. |
| `packages/learn/src/client/reading/step-material.tsx:111` | `StepBody` | Explained: source selection is shared by the displayed blocks and ends with the displayed edition, rather than following newer navigation metadata. |
| `packages/learn/src/client/reading/step-material.tsx:155` | `ReadyStep` | Held for DSL-79: same callable owns focus recovery as the offer changes and the new-edition controls (`:192–215`). `StepMaterial`'s pending/failed branch at `:249–278` is also untouched and has no baseline finding. |
| `packages/learn/src/client/reading/step-read.ts:24` | `reconcileStep` | Held for DSL-79: retained material and published navigation split at `:23–51` within the planned same-step reread span `:23–85`; the existing reason comment remains. |
| `packages/learn/src/client/reading/step-source.tsx:62` | `SavedCopy` | Justified exception: straightforward list of retained file facts, with a link only when both the scoped URL and server download flag permit it. |
| `packages/learn/src/client/reading/step-source.tsx:95` | `OriginalOnly` | Explained: original-only means the live URL is not the inspected copy; keep the inspection metadata for missing or non-web addresses. |
| `packages/learn/src/client/reading/step-source.tsx:125` | `SourceContent` | Justified exception: direct availability and locator projection, with the derived/reference distinction explicit in the excerpt heading. |
| `packages/learn/src/client/reading/step-source.tsx:165` | `SourceResult` | Explained: retry in place, but close/cancel the source before recovery changes the window's context; keep the existing retry focus comment. |

### Ticket self-check

Cases below are existing owned interfaces, unchanged and exercised by the aggregate check. For scope or documentation-only rules, the non-runtime check is named instead of adding an application test.

| Rule | Code or artifact | Test or check |
| --- | --- | --- |
| D1/D5 and acceptance: keep existing lint, public JSDoc, tags and complexity active; no rule, config, fixture, guidance or DSL-87 changes in 02. | Comment-only hunks in the listed Client files and two assigned fixture helpers; no tooling changes. | Diff scope and current lint stage; the new policy and its fixtures belong to 06. |
| D2/D4 and acceptance: reconcile each original diagnostic and distinguish a peer hold from an exception; do not rescan or evade the threshold. | 40 original findings in 02-A–E above, with file, line, callable and rationale. | Match the rows against [01's exact path/line map](../map.md#baseline-assignments-for-dot); no source reshaping or suppression. |
| D3 and acceptance: explain why, preserve existing useful local comments, skip boilerplate and keep observable behavior and evaluation unchanged. | Only comments added; the source bodies and assertions are identical. | Diff review and existing JSDoc tag checks in the `lint` stage; no new application tests. |
| Opening acceptance, replay and ordered cursor: ignore aborted deliveries; unknown ordered topics advance without rereading. | `watch-changes.ts`: `consume`, `noticeFor`. | `each validated opening is accepted and an unknown topic advances replay without rereading`; `an aborted item cannot advance the cursor and terminal completion is unavailable`. |
| Recovery: only a Learn cursor refusal resets the same stream; retry one internal failure at the handled cursor, not repeatedly without progress. | `watch-changes.ts`: `createStream`, `run`. | `only a Learn cursor refusal restarts the same stream with null`; `one internal interruption after acceptance reopens at the cursor and cannot loop without progress`. |
| About read: reject stale identity, honor confirmed removal before list refresh, and recover an interrupted read regardless of which event arrives first. | `library/window.ts`: `#loadAbout`, `#acceptOpening`, `#forgetRemovedCourse`. | `the existing window rereads acknowledged edits and keeps a removed selection closed`; `correlates an About internal reply with the stream interruption (%s)`. |
| Visible list: coalesce invalidation, reject an obsolete page or probe, and preserve the failed-watch readiness gate. | `library/window.ts`: `#select`, `#readIfVisible`, `#finish`. | `a view intent during watch failure waits for acceptance and reads only the new view`; `a replaced empty section response cannot launch an unfiltered probe`; `a late reply cannot overwrite the latest page and a retry preserves its selection`. |
| Program/step: verify Next against the accepted program, keep material on outline retry and ignore a response for an abandoned route. | `library/window.ts`: `#followNext`, `#loadProgram`, `#acceptProgram`. | `Next revalidates published order, and a read failure retries that same destination`; `outline retry preserves material and an obsolete retry cannot replace a refreshed step`; `changing the selected course abandons the previous program read`. |
| Keep confirmed library emptiness, unreadable results, failed-page detail and the submitted query distinct. | `library/list-state.tsx`: `ReadyListState`, `UnavailableListState`; `library/views.tsx`: `TitleSearch`. | `unreadable courses stay visible and are never called a wholly empty library`; `a read error offers a retry without a modal and reports the retained requested page`; `exposes the trimmed submitted query only where search is active`. |
| Retain planned modules and scope the refusal to the attempted lesson. | `reading/program-page.tsx`: `ProgramModules`. | `all-unprepared modules keep their planned maximum and explain chat-only preparation`; `a waiting course keeps lesson names and supplies guidance only when a lesson is chosen`. |
| Preserve the displayed material and its source/file context through image or source failure. | `reading/step-image.tsx`: `ImageFigure`; `reading/step-material.tsx`: `StepBody`; `reading/step-source.tsx`: `OriginalOnly`, `SourceResult`. | `retries one authorized image without dropping its alternative, caption, source or neighboring material`; `discards a closed chip result and retries only the current exact pin after a read fails`. |
| D3/D4 and [What to test](../../../AGENTS.md#what-to-test): no new product seam, vendor test, manual stand or screen verification. | Existing aggregate command, including its offline regression stage; no runtime edit. | `pnpm run check` under the group-2 lock; `git diff --check` and commit lint independently. |
| DSL-79 known overlap: keep work separable while peer-owned regions are in flight. | Four held rows above. `panel.tsx`, `step-read.ts`, and `#showStep` untouched; `StepBody` is separate from `ReadyStep`. | Diff against the ticket base and published peer-note ranges; no fixture overlap in 02. |
