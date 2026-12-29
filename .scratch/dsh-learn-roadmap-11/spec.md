# DSL-11: Mark theory as studied and see confirmed progress

**Status:** ready-for-agent

**Authority:** [Task DSL-11, Issue #19](../dsh-learn-roadmap/issues/11-mark-studied-progress.md), its
[completed preparation](../dsh-learn-roadmap/issues/11-mark-studied-progress.md#preparation) at
`c4abadea0ec1c1864376f8453024c269b70a0972`, and [PRD §9.2, §9.5 and §11](../dsh-learn/prd.md#L360-L371)
([formula](../dsh-learn/prd.md#L397-L410), [scenarios 5 and 14](../dsh-learn/prd.md#L433-L449)).
This specification does not change the Task's `claimed` status or start tickets or implementation.

## Problem Statement

Opening or reading a theory step should not count as completion. When the learner deliberately
marks a step, they need to know whether the mark was saved, see the change everywhere that shows
progress, and find the same result after a reload or restart. A lost response must not be presented
as either a saved mark or a known failure. Learning progress must not be confused with points,
module preparation, or formal course passing.

## Solution

Add the learner's «Отметить изученным» action to the existing text-step panel. Store the first
confirmed mark once under the step's stable identity, then show its effect on the step, lesson,
module and course using the existing server calculation. Keep scores and all point-based states
unchanged. If saving is uncertain, read the current step before showing a result or offering a
status check. Reuse the current reading and library surfaces, window state, event stream, and
native UI primitives. Share the behavior with a future video placement without building that
surface in this Task.

## User Stories

1. As a learner, I want to mark the theory step I have actually studied, so that reading and completing it are different actions.
2. As a learner, I want opening, scrolling and Next not to complete a step, so that navigation leaves my learning record alone.
3. As a learner, I want one visible saving indicator and Next disabled during the save, so that I know which action is in flight.
4. As a learner, I want a saved mark, updated step and lesson counts, and unchanged points, so that I see exactly what my action did.
5. As a learner, I want the confirmed mark after reopening the step, reloading the panel or restarting DSH, so that work does not depend on a tab or chat.
6. As a learner, I want a second press or another window's concurrent press to keep the first mark and its time, so that one step counts once.
7. As a learner, I want a clear, retryable write failure without losing the visible material, so that I can return to reading or try again.
8. As a learner, I want a lost write response checked automatically, so that I don't have to guess whether the mark exists.
9. As a learner, I want a neutral status dialog only if the automatic check also fails, so that I can check the same operation without sending it again.
10. As a keyboard user, I want focus inside that dialog and back on the initiating control on Escape, so that I can dismiss it without changing durable state.
11. As a learner, I want a confirmed mark to survive a new version, a formatting correction or a move to another lesson, so that editing does not erase work I did.
12. As a learner, I want an unsaved mark on an outdated version refused and the current content shown, so that I do not accidentally mark content I did not see.
13. As a learner, I want a removed step excluded from current progress and its material handled by the existing navigation recovery, so that an old mark is not attributed to a different step.
14. As a learner, I want an unreadable mark to be recoverable without silently losing the original, so that I may explicitly mark the step again.
15. As a learner, I want courses written by a newer plugin protected against writes, so that a compatibility problem does not overwrite my data.
16. As a learner, I want a save to survive a chat switch or another visible copy of the tab, so that the panel creates no second request.
17. As a learner, I want another panel to see the saved mark and a hidden panel to catch up once shown, so that both reflect confirmed data.
18. As a learner, I want a late reply to update applicable progress without taking me back, so that my current step, focus and position stay where I chose them.
19. As a learner, I want equally weighted steps within a module, so that three of six completed steps mean 50% regardless of lesson lengths or exercise points.
20. As a learner, I want the course percentage to use the plan's weights, including zero contribution from unprepared modules, so that it does not overstate progress.
21. As a learner, I want 100% only when all steps are complete, so that display rounding cannot hide an unfinished step.
22. As a learner, I want a practical step to count only after its success criterion is met, including at zero points, so that partial points alone do not mark it complete.
23. As a learner, I want separate labels for progress and points on the existing reading and library surfaces, so that neither looks like the other or like formal passing.
24. As a learner using a narrow panel or another theme, I want readable controls and a stable layout during saving, retry, refresh and resize, so that the feedback is not lost.
25. As a learner, I want a video step to use the same marking rule but no exercise to offer the action, so that completion has one meaning across the product.
26. As an agent reading course or step state, I want the same confirmed facts without a write tool for marks, so that only the learner can make the decision.

## Implementation Decisions

### D1. Owner-only action and stable identity

- Use the existing owner-authenticated RPC surface for `dsh-learn/markStudied`, not an agent tool.
  The required input is `courseId`, `stepId` and the displayed positive integer `stepVersion`;
  `presentationRevision` is not a write input. A press is the decision, with no confirmation
  dialog and no unmark action. Only a text or video step of the effective composition can be
  marked. No read, scroll, video playback, Next, or practice result writes a theory mark.
- Keep Gateway form/access enforcement and the existing typed application errors. Within Learn,
  check access, form and course, then resolve the current step in that course, then check for a
  repeat, then recipient diagnostic, version and remaining operation rules. The step precedes the
  repeat because the reply needs its current lesson; a removed or foreign step is not a repeat.
  Compare the shown content version only on a first mark. A presentation-only change is not a
  version refusal. An exercise is refused, not completed by a mark. Use the existing details and
  codes, including `step-version-outdated` with `stepId`, `requestedVersion` and `currentVersion`.
  A wrong field type such as a string `stepVersion` is `gateway/input-invalid`; a numeric
  version below 1 is `dsh-learn/invalid-input` with the field issue before any write.
  See [operation](../../docs/contracts/reading.md#L815-L851) and
  [input order](../../docs/contracts/conventions.md#L99-L117).
- The idempotency key is `(courseId, stepId)`, not the content version, window, request or chat.
  The first confirmed write wins in the existing course write queue. A repeat, including one after
  the version changes, returns its original `studied.stepVersion` and `studiedAt`, and the current
  `lesson` and `metrics`; it writes nothing and emits nothing. `StudiedResult` is those three
  parts, not a second API or a full program snapshot. Refusals before the write do not mark the step.

### D2. Durable acknowledgement and preservation

- In the isolated existing native profile store, the `studied_marks` record is the deciding
  write. It holds the owning course, stable step, version the learner saw and time of the first
  mark. Use the existing queue, native write acknowledgement, storage generation and recovery
  rules. Before acknowledgement there is no success; unknown acknowledgement is not proof of
  absence. Reopen or otherwise read confirmed store state through the existing recovery path
  before using an uncertain write as a basis or retrying it on the server. Observer or transport
  failure cannot undo an acknowledged mark. The normal mark writes no second deciding record,
  no saved progress summary, and no new course change number or score. Do not close a pending
  proposal; existing rules recalculate its consequences from the fresh facts when applicable.
- Append storage generation history for the new table after checking the relevant fresh main
  inventory; reserve no ordinal in this spec. A supported prior profile opens with no marks
  and intact courses. An unreadable mark is not durable completion: the existing repair rule
  lets the learner explicitly mark again; preserve the raw value with a confirmed
  `set_aside_records` write before its replacement, and retain the unreadable indication in the
  agent view. Unknown generation is never stamped or cleaned; refuse writes to a course with a
  newer record as `dsh-learn/content-unavailable`, reason `record-newer`. No destructive migration
  or changes to cleanup policy: include marks in the existing ownership inventory for intentional
  course deletion. See [technical design §8](../dsh-learn/technical-design.md#L383-L412),
  [write scopes](../../docs/ARCHITECTURE.md#L184-L188), [ADR 0001](../../docs/adr/0001-course-storage-and-recovery.md#L5-L19),
  and [persistence](../../docs/contracts/entities/persistence.md#L45-L108).
- Keep an existing mark across course reads, restart, removal of a conversation, a move to
  another lesson, a presentation correction, and a confirmed change of meaning on the same
  step. It continues to record the original version. If a step is removed, keep its old mark
  in history but don't count it anywhere in the current effective composition.

### D3. One confirmed projection

- Wire confirmed facts to the [DSL-89 server calculator](../dsh-learn-roadmap/issues/89-confirmed-progress-core.md#L73-L84)
  for the affected reads and write result. Use the effective plan and published compositions and
  the actual confirmed marks on text/video. An exercise contributes its existing success fact
  for the effective version, not its points; the DSL-11 fixture may supply that fact without a
  new exercise engine. The client, library and agent do not calculate percentages independently.
- Each lesson shows its current completed and total steps, independent of points. Steps within
  a module all have equal weight; a module is not a mean of lesson percentages. Lesson and
  module completion reflect completed steps; preserve DSL-89's zero/incomplete treatment of a
  module with no steps. Course progress is the sum of each plan weight times the exact module
  share, including zero for an unprepared module without redistributing its weight. Floor at each
  display boundary, once after the exact course sum, never sum floored module percentages.
  The displayed integer may stay the same after one more completed step. Keep score, maxima,
  threshold, formal passing and score-based library grouping independent of this change.
- `getStep` returns `studied` and `completed` for the effective theory step; an existing mark can
  be for an older content version. Unmarked theory has no mark; exercise `studied` is always
  `null`. Preserve [the existing historical read contract](../../docs/contracts/reading.md#L531-L565):
  when requested, show only a previously published version or presentation, with no action or
  `studied` display for a read-only former version; a removed historical step has no current
  lesson or position. `getProgram` projects markers, lesson counts/status, modules and course
  metrics. `getCourse` and `listCourses` supply the same confirmed course percentage without
  changing their other fields. Existing read-only agent consumers continue to see the same
  authoritative facts, without a new writer. No stored lesson/module/course percentage.

### D4. Window ownership, response and invalidation

- Keep one `watchChanges` subscription and one mark/recheck state in the existing window owner,
  scoped to the addressed course and step. Right and bottom copies, remounts and chat switches
  show the same operation. Local actions and resize do not send another mutation. Publish one
  existing `progress` event with `courseId` and `stepId` only for a newly confirmed mark, after
  releasing the course queue; publish none for repeats, refusals or an unconfirmed outcome.
  The event invalidates reads, it is not the new snapshot. Losing the event does not require
  another write. See [window and stream](../../docs/contracts/conventions.md#L553-L588),
  [write/event contract](../../docs/contracts/reading.md#L831-L851) and
  [ADR 0001](../../docs/adr/0001-course-storage-and-recovery.md#L9-L19).
- The initiating panel uses the confirmed `studied`, `lesson` (including markers) and course
  `metrics` of the reply; obtain module progress and any other data not in the reply from their
  existing reads, not from invented response fields or client arithmetic. Other visible panels
  refresh the applicable `getProgram`, `getCourse`, `listCourses` and `getStep` if the event step
  is open. Off-screen data can be marked stale; with no visible copy, read each applicable
  result once on show. Preserve actual route, step identity, current selection, scroll and
  focus. A late reply cannot reopen the old step, apply an old lesson to a different lesson or
  overwrite a newer accepted read. No full view replacement just to update metrics.

### D5. Known and unknown outcomes

| Event | Visible behavior and next action |
| --- | --- |
| Explicit press on the eligible step | Button «Сохраняем…» with one in-button indicator; «Следующий шаг» disabled. No optimistic mark, counter or points change. |
| Confirmed reply or recheck finds a mark | Show the confirmed data and disabled «Изучено». Show «Отметка сохранена» below the actions until leaving that step. On a later ordinary open show only disabled «Изучено». |
| Known `dsh-learn/write-failed` | Keep the mark absent and the material available; restored actions permit retry. Below them show «Не удалось сохранить отметку» and «Шаг пока не отмечен изученным. Материал остаётся доступен; подтверждённые результаты курса не изменились. Можно вернуться к чтению и повторить отметку.» «К материалу» dismisses this feedback and focuses the material heading without a request. |
| `dsh-learn/step-version-outdated` | No mark; read and show the new current content. Do not submit a replacement mark automatically. |
| Other determinate refusal | Missing/deleting course returns to the library; missing/removed step reports it and rereads the program without reopening the old step or replacing visible material with a different one. Keep existing diagnostic/unprepared explanations and compatibility refusal; exercise cannot offer the control. |
| Lost response, restart, cancellation or another contract-defined unknown write outcome | Keep prior confirmed values and read `getStep` once automatically for the original course and step, **without** pinning the old version or sending a second write. Keep the one action indicator while that read is pending. |
| Successful recheck without a mark | Close any overlay, restore unmarked/retryable state. A read failure is not proof of absence. |
| Automatic recheck fails | Keep outcome unknown and open `REQ-STATUS`. «Проверить статус» reads the same step again, not a write; a failed check leaves it unresolved. The check is single-flight, with no concurrent second indicator. |
| Escape from `REQ-STATUS` | Close the overlay and return focus to «Отметить изученным» while that context remains active. Do not clear the unknown outcome, write, resubmit or navigate. A later explicit press is a safe repeat; a confirmed later read resolves the state. |
| Ordinary read fails | Use its existing read-error and retry flow, not `REQ-STATUS`. |

Keep the localized overlay title «Не удалось получить ответ», its layout and exact action
«Проверить статус». The body for a mark is «Пока не удалось подтвердить, сохранена ли отметка.
Проверьте статус этой же операции без повторной отправки.» It does not assert that anything new
was stored. This is the [accepted reversible choice](../dsh-learn-roadmap/issues/11-mark-studied-progress.md#decided-by-dot).
The generic overlay presents a caller's status action; DSL-21 and DSL-32 own their own later
integration. Use the [outcome conventions](../../docs/contracts/conventions.md#L199-L204),
[repeat contract](../../docs/contracts/conventions.md#L378-L393) and
[LIB-29](../../docs/business-logic/library-and-navigation.md#L95-L101).

### D6. Scoped native presentation

- Keep the action row under the text material with the established Next control. Stack with a
  full-width mark above Next when both don't fit, as on 300 px; keep one row at the shown
  480/640/1440 layouts. Keep the existing shown/hidden outline at 1440. Do not ship the prototype
  links or the extra narrow «Текущий материал изучен» and «Баллы и лучший результат сохранены».
- Compose native `Button`, `StateDot` where suitable for mark or busy feedback, native focus
  primitives and `Modal` using the existing theme roles. The Learn-owned action/feedback,
  recheck content and solid progress track are not complete SDK components. Preserve the error icon/text hierarchy,
  keyboard and focus feedback, readable disabled labels, and no second spinner. No duplicate
  theme system. Use a muted filled track and an accent fill at the places where the corrected
  surfaces use a scale; retain textual-only captions in the existing compact rows. Keep plan
  weight and preparation separate from learner progress. Use the established action placement
  and reserved geometry on Courses/My Learning, About/Program, and lesson/outline; no redraw of
  their frame or conversion of counts into a client percentage.
- Follow [design acceptance](../../docs/agents/design-acceptance.md#L7-L31) and
  [DESIGN roles](../../DESIGN.md#L296-L350). Match substance, hierarchy, position and density
  at applicable widths, not hardcoded Penpot colors or radii. Use base and `dsh-claude-style`
  Light/Dark, meaningful state, track and focus contrast of at least 3:1 by tone, and soft
  labelled-button/card borders. The `REQ-STATUS` 1440-context raster for
  `bb65c48f-7d07-8089-8008-f31816d8b112` lacks a visible title; design authority is the agreed
  title and the matching 268/440 reference states, not that raster omission. The saved STUDIED
  sample's 2/6 is corrected to 3/6 while 4/6 points stays. No render, export or board changes
  for this specification.

### D7. Parallel boundaries

DSL-11 owns mark RPC/storage, confirmed read projections, window mark/recheck state and
presentation of the values. [DSL-84](../dsh-learn-roadmap/issues/84-native-panel-motion.md#L29-L35)
owns native row, tab, menu and disclosure effects. [DSL-85](../dsh-learn-roadmap/issues/85-panel-transitions.md#L29-L35)
owns shared view transitions and visual motion of progress; DSL-11 supplies values and stable
geometry without moving controls or delaying updates. DSL-15 owns chat-only diagnostic work;
DSL-47 owns search and its configured-provider decision. No new provider gate or edits to
either. Agree disjoint changes with Dot at the ticket step, keep shared integration edits to
the smallest relevant boundary, and serialize merges on fresh main. No shared refactor,
duplicate calculator, new UI framework, dependency, custom runner, or backend.

## Scenario and Design Trace

All 16 exact IDs, widths, original coverage and visual exceptions are in the
[preparation inventory](../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L269-L297).
The names below are from the [screen registry](../dsh-learn-roadmap/screens.md#L20-L35)
and [component sheet index](../dsh-learn-roadmap/screens.md#L49-L68); `{w}` replaces the repeated
width in the indexed name, not a new state. Scenario numbers below are the ones DSL-11 owns.

| Scenario or design | Named state / specimen and obligation | Stories and decisions |
| --- | --- | --- |
| PRD §11.5 | Explicit theory mark; only confirmed progress changes; points unchanged across reads and restart. | 1–18, 23–26; D1–D6 |
| PRD §11.14 | 3/6 = 50%; weight by steps, not lessons or points. Criterion success, including at zero points, is distinct from partial points alone. Unprepared weight contributes zero; exact final floor. | 4, 17, 19–23, 26; D2–D4, D6 |
| `STUDIED` saving | `Pending / mark-studied / {w} / Sidebar {w} / 03 text / Full content` at 300, 480, 640; `Pending / mark-studied / 1440 / S3 — Текстовый шаг / Full content` and its `S3 — Текстовый шаг — Программа скрыта` variant. | 1–4, 16, 24–25; D1, D4–D6 |
| `STUDIED` saved | `Saved / material studied / {w}` at 300, 480, 640, 1440; also `Saved / material studied / 1440 / program hidden`. | 4–6, 11, 17–18, 23–24; D2–D6 |
| `STUDIED` failed | `02 Errors / Error / text / mark-failed / 640 / Full content`. Other widths follow the saved layout, with known-failure feedback and recovery. | 7, 24; D5–D6 |
| `REQ-STATUS` | `Overlay / Request status unavailable / viewport300`, `viewport480`, `viewport640`, `viewport1440`; 268 px at 300, otherwise 440 px. Same check and neutral mark copy on each. | 8–10, 16, 24; D4–D6 |
| `C-13` | `Прогресс, баллы, попытки и feedback`, `MaterialProgress` empty, partial and complete; separate point lines. Integrate with the corrected Courses/My Learning, About/Program and lesson/outline presentations. No attempt, result or limit controls from the sheet. | 4, 17–24; D3–D4, D6–D7 |

## Testing Decisions

Use the already agreed seams. Assert external replies, changed versus unchanged values, actual
write/event count, accessible UI and whether the learner stays in place. Name the responsible
owner and smallest applicable prior art below; tickets will resolve exact edit boundaries, not
invent a new seam. Expectations must be independent of the code. Fixture results are not
permission to rewrite scoring or add a new diagnostic/control surface.

| Cases and rules | Smallest owned seam and prior art | Independent observations |
| --- | --- | --- |
| T1 — D1–D2; STUDY-01/03/07/09/10/12/13; COURSE-28/31/79/83/99 | Reading mark service with the existing typed repository and write-scope seam over a temporary owned store, following the [reading service tests](../../tests/host/reading/step.test.ts#L11-L43) and [native store fixture](../../tests/integration/fixtures/native-store.ts). Control faults at the owned port. | Text and a video-kind fixture are accepted; exercise, foreign/missing/removed/unprepared step, wrong input, draft/missing/deleting course, diagnostic wait and outdated version are refused with the contracted code/details and no mark/event. Assert the order with competing conditions: removed step wins over old record; same-step repeat wins over diagnostic/version; presentation-only revision remains eligible. Concurrent first attempts leave one time/version. Moving or confirming new content leaves the mark intact; a removed step stops contributing. Forced known write failure leaves former state. |
| T2 — D2; COURSE-101/103 | Existing locked SQLite reopen/fence cases in [storage integration](../../tests/integration/storage-generation.test.ts#L154-L269), and the [generation inventory gate](../../tests/tooling/storage-generation.test.ts#L211-L225). | Supported previous profile opens with unchanged courses and an empty new table; first mark survives a real close/reopen with exact time/version. Unknown acknowledgement is neither confirmation nor a known failure; no retry or invalidation based on it before confirmed readback. Damaged mark is kept until explicit replacement; preservation precedes replacement and the agent's unreadable indication remains available. Newer records and unknown generation do not get replaced, cleaned or restamped. |
| T3 — D1, D3–D4; STUDY-03/04/07, PROG-01–08/11–17, STEP-22 | Existing [native generated-Client RPC integration](../../tests/integration/library/native-rpc.test.ts#L223-L307), extended at its real adapter boundary; use the [library snapshot seam](../../tests/integration/library/course-list-snapshot.test.ts#L336-L382) only for additional projection gaps. | One normal native write reaches the store, returns the literal `StudiedResult` and emits one scoped `progress`. A repeat keeps the original stored version/time, emits no new event and reads today's lesson and metrics. The four named consumers agree on their affected fields; e.g. 2/6 becomes 3/6 with 4/6 points unchanged, and the course's exact 36→45% example with weights 20/50/30, full/2→3 of 6/unprepared. Show marker change, preparation/score invariance and scope. Reuse DSL-89's existing uneven-lesson, 33/99/100%, 84/8/8 and success-fact evidence; do not duplicate that numerical matrix. |
| T4 — D4–D6; STUDY-02/04/05/06/08/11, LIB-29, NAV-34/46 | Mounted Client `apply(ctx)` with fake services, as in [step window](../../tests/client/step-window.test.tsx#L562-L625) and [event/resume](../../tests/client/step-window.test.tsx#L823-L874). Exercise existing native primitives through the mounted surface, not their internals. | No mark request from reading, scrolling, Next, history or exercise; one save across two copies/chat switches, one automatic `getStep`, no optimistic mark, no navigation on late response. Known failure allows retry and restores heading focus without a request. Automatic recheck found or not found keeps the overlay closed; failed check opens the exact title/body/button. Check repeats only reading; assert found/absent/recheck-fails, Escape focus and explicit retry, stale and removed case handling, separate normal read error. Hidden window rereads once on show, another open panel updates on event, unrelated step/course notices do not replace visible material. |
| T5 — D2, D4–D7; scenarios 5/14 and design states | Existing disposable Russian fixture and addressed [reading browser seam](../../tests/e2e/russian-design-reading.ts#L2194), following [material and comparison](../../docs/agents/design-acceptance.md#L33-L49). Extend fixture only for the new states. | One real mark and restart, interrupted save and real readback, both outline states at 1440, existing layout anchors and no jump on progress refresh; compare exact states to retained boards at the named widths with the documented exceptions. In base and Claude Style Light/Dark verify meaningful contrast, actual focus, keyboard and disabled/error behavior with no axe violations. Keep the genuine lifecycle path distinct from deterministic failure timing. No re-export or vendor-only tests. |

The product check and full check are later steps. Implementers and reviewers use targeted
checks; the coordinator runs the existing locked full check once on each corrected integrated
group, with the normal final gates. No stand, browser or application check is run to publish
this documentation. See [workflow checks](../../WORKFLOW.md#L164-L169).

## Out of Scope

- Video media and visual mark placement (DSL-10); navigation resume (DSL-12), starting diagnostic
  (DSL-15), validating plan weights (DSL-16), preparation cards and retry (DSL-18), and changed-plan
  consequences or editing versioned material (DSL-19).
- Exercise mechanics, storing attempts, feedback, zero-point practice UI, scoring/threshold,
  best/last result and history (DSL-21–29, DSL-58); no score or formal-pass policy change. The
  diagnostic card and the change-limit controls/form from C-13 are chat-only, not planned panel
  work. Status overlay integration for other operations remains with DSL-21/32.
- Native effect/transition work (DSL-84/85), DSL-47 search or consent work, shared design-system
  changes, new or edited Penpot boards, new dependencies or separate infrastructure.

## Further Notes

The preparation record preserves the exact reference evidence and localized wording. The current
contract governs when a prototype sample conflicts with real counts or UI behavior. Code ownership
and precise ticket slices will be recorded in the next workflow step; not in this specification.
