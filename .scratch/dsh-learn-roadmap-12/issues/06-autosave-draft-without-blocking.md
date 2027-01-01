# 06: Autosave a draft without blocking navigation

**What to build:** Typing in the real fixture input saves the answer through the existing owner RPC and lets the learner leave without waiting. The open window retains edits on a failed or slow save, and returning after reload or failure reads the last actually saved draft. No submission, recovery subsystem, confirmation, browser persistence or loss guarantee.

**Blocked by:** [05 — Open a text exercise with its saved draft](05-open-text-exercise-with-saved-draft.md) (strict published form, classified records, native readback and existing input).

**Status:** resolved

## Inputs and states

- [Spec D4–D6](../spec.md#L75-L93), [saveDraft](../../../docs/contracts/exercises.md#L20-L54), [autosave](../../../docs/contracts/conventions.md#L468-L484), [window copies](../../../docs/contracts/conventions.md#L553-L576) and [authoritative acknowledgement](../../../docs/ARCHITECTURE.md#L185-L189). Q1 is the [owner's answer](../../dsh-learn-roadmap/issues/12-continue-where-left.md#L200-L203). Use existing native course queue and typed publication fence; never decide success from transmission alone.
- **C-06** `Text · Empty`, `Filled` and focus, **C-12** «Не удалось сохранить черновик», **C-05** local feedback, and the unchanged ordinary **`READING`** step context: [exact IDs and original paths](../map.md#existing-state-ids-and-original-paths). Do not reproduce the C-12 claim that a request necessarily was not sent, or any separate Run/Check status or REQ-STATUS dialog.

## Expected file writes

- Host: a draft command owner under `packages/learn/src/host/reading/service/` and guarded record write under `packages/learn/src/host/reading/storage/`, using 05's classifiers and existing native course-scope adapter. Thin bindings in `packages/learn/src/host/reading/index.ts`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/rpc.ts`, `packages/learn/src/host/types.ts`; `packages/learn/src/host/library/events/index.ts` only if a narrow invalidation adapter is needed. Append one storage generation for the authorized draft-only `set_aside_records` v6 original inside the existing preservation inventory; no new table, preservation reason or independent worker.
- Client: narrow shared draft scheduling owner in `packages/learn/src/client/reading/` and hooks into `packages/learn/src/client/library/window.ts`, `packages/learn/src/client/panel.tsx` (the established visibility boundary), `packages/learn/src/client/reading/step-material.tsx` and `packages/learn/src/client/reading/lesson-copy.ts`; thin `packages/learn/src/client/reading/api.ts` and `packages/learn/src/client/host-types.ts` bindings. Keep the queue one per window/step, not one per editor/copy or per event. Full conflict and earlier-answer interaction belongs to 07.
- Focused evidence: new command and mounted draft cases at current seams (`tests/host/reading/save-draft.test.ts`, `tests/client/draft-save.test.tsx`), plus the existing `tests/integration/library/native-rpc.test.ts` and `tests/integration/storage-generation.test.ts` for ordinary acknowledged write/reopen and new preservation behavior. Target ≈315–365 changed lines with the existing owners; no duplicate timer, recovery or storage tests.
- Reserve only the addressed scenario-10 witness in `tests/e2e/russian-design-reading.ts` and, if its existing route needs a caller, the scoped `tests/e2e/stand.spec.ts` hook. Use 05's fixture, no new mode/runner/port binding or mock activity/draft as product evidence. This reservation serves later T5; no stand or browser run in this ticket.

## Acceptance criteria

- [x] `saveDraft` validates the complete addressed course, step/version/variant, input shape/length and revision in the existing scope. It accepts validly shaped incomplete/empty data, stores one current draft with incremented revision and null `resetFromRevision` on real change, and never submits or changes attempts, marks, points or course change number. Normal wire/domain refusals retain their documented code/details.
- [x] Equal replay does not write or emit; different stale input returns exact `dsh-learn/draft-conflict` and `current` without replacing it. Emit one scoped `draft` only after a confirmed change and scope release. Preserve a damaged value before replacing it after actual new learner input; newer or unknown state does not authorize an overwrite, cleanup, retry or success notice.
- [x] One shared queue across copies admits one outstanding request per step, captures the latest input and uses the existing one-second pause and five-second continuous cadence. Step exit, `visible: false`, page hidden and close attempt the send without delay to navigation. A late save cannot change another step or edit; no write for unchanged/placeholder contents.
- [x] A normal write failure/lost response leaves current input in memory with the exact notice and ordinary retry, including contracted timed/next-edit retry where the existing guards permit it. On reopening read only the last actually durable draft, never promise a five-second loss cap. A confirmed ordinary save survives native reopen; neither a mock close nor HTTP dispatch alone proves durable success.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| D4/D5 / T2–T3; draft service and guarded storage writer | Typed service cases for admission/limits/version/revision, equal retry and real stored conflict, damaged preservation, newer/unknown refusal; extend the native path once for exact acknowledgement, one event and durable reopen. No unchanged-event replay check in every transport. |
| D6 / T4; draft scheduler and window visibility binding | Mounted controllable-clock test of one/five seconds, input during write, switch/hide/close attempt, a late refusal and retained input, retry and unchanged guards. Assert independent requests and state, not platform timer internals. |
| T5 later; existing Russian reading witness | Verify actual native typed edit and same-profile readback, not required as an implementer test. Keep crafted timing/refusals separate from the installed lifecycle result. |

## Comments

- Planned only. Q1 is the sole restart guarantee; Q2 and cross-window choice are handled by 07. T5 is executed later on the integrated candidate under the ordinary product-check route.

### G5 implementation evidence — 2027-01-01

- **Decided by Dot:** `set_aside_records` v5 cannot account for draft originals: its strict forms cover last place, numbered course changes, profile records and studied marks, but not a course/step/version draft. At integrated main `61b7aff4f2fdb6e8c0ae70b974e1c0ae8db21862` and Task base `c71e2dcf0aef03702281b0cb2d5dc4465e772e61`, append only generation 20, v6 for the exact `drafts` source key and course owner. Keep generations 1–19 and their digests, the v5 profile-only layout, the `damaged` reason and existing deletion proof. Unknown acknowledgement quarantines the original deciding address in that opening; neither preservation nor replacement is repeated until a native reopen establishes the slot.
- Implementation and test tree: `b83fe9dce7d3f6f063edfe96f964d6434c9da653`. Locked Learn dependencies and installed DSH `0.3.0-rc.4`, Node `24.22.3`, pnpm `11.9.0`; frozen offline install succeeded. Verified native `@Remote`, Gateway's carrier-error representation, and the SDK input's ref/HTML attributes. `host/index.ts` changes require the coordinator's pre-review activation check.

| Rule | Owner and observed seam |
| --- | --- |
| D4/D5/T2, strict address/current form, input and revision; no submission or attempt | `reading/service/save-draft.ts` plus `reading/storage/step-snapshot.ts`: `save-draft.test.ts`, `step-snapshot.test.ts` and `rpc-errors.test.ts` cover field limits, stale version, wrong kind, missing/deleting/diagnostic/unprepared steps, cancellation and scoped admission. The generated owner RPC distinguishes native `gateway/input-invalid` from `dsh-learn/invalid-input`. |
| D4/D5/T2/T3, one deciding row, conflict/current, equal replay, native confirmation and publish after release | `reading/service/save-draft.ts`, `reading/storage/draft-write.ts`, `host/rpc.ts`: typed test observes the scope release and no publication on refusal. The existing generated `native-rpc.test.ts` path wrote revision 4, read it back with unchanged program, points, completion and attempts, observed one exact payload-free `draft` event, replayed and exercised stale conflict, and reopened the same SQLite database containing the acknowledged row. |
| D4/D5/T2, durable known-damage preservation and refusal for disputed, newer, unknown or failed outcomes | `draft-write.ts`, `set-aside-record.ts`, `record-writer.ts`: `storage-generation.test.ts` covers prior generation 19 promotion with unchanged rows, gen20 append-only hashes, preservation before the original slot changes, exact raw bytes through reopen, independent failed and unknown acknowledgements, key/owner/layout disagreement and deletion ownership. Neighboring source tests cover unchanged last-place preservation and synthetic deletion/current-generation fences. |
| D6/Q1/T4, one queue per window/step; pause/cadence; nonblocking exit, copy hide, document hide and close; retention, retry and late refusal | `draft-autosave.ts`, `library/window.ts`, `panel.tsx`: `draft-save.test.tsx` mounts the ordinary input in Strict Mode and checks two copies, exact addressed sends at 1/5 seconds, latest input during a write, no placeholder/unchanged send, no wait on departure, saved-vs-local readback, known failure and missing reply, manual/timed/next-edit retry, carrier readiness and terminal refusals. An old acknowledgement or edition does not replace text or cause a new write. |
| D7/T4, structural mounted pairs | C-06 `…03397ad1` ↔ empty/filled native single-line input, persistent label, placeholder and retained keyboard focus in `draft-save.test.tsx` and `step-window.test.tsx`; C-12 `…061a8f29` ↔ retained input and local «Не удалось сохранить черновик», without a claim about transmission or Run/Check status; C-05 `…05365601` ↔ local alert and native Retry, no dialog/toast; four archived `TEXT-READY` widths ↔ the unchanged marker strip, lesson header, material/Next and outline in `step-window.test.tsx`, `lesson-frame.test.tsx` and `step-material.test.tsx`. These are structural, not pixel/contrast or live pairs. |
| T5, later (scenario 10) | `tests/e2e/russian-design-reading.ts` only: reserved the exact fixture's typed edit, native acknowledgement and addressed `getStep` readback on the existing `NATIVE_MATERIAL_ONLY` route. No new mode, browser environment, interception, launch or change to `stand.spec.ts`. This snippet does not prove a same-profile restart. |

**Checks:** Receipts under `.local/task-runs/dsh-learn-roadmap-12/g5-06/`: each named prefix has the exact command, stdout, stderr and exit; scoped source coverage retains LCOV. `host-coverage-final` 374/374, `client-coverage-final` 130/130, `branch-audit-final` 222/222 changed-line branches (91 Host, 131 Client), all exit 0. Broader unchanged source within those reports is not an aggregate gate. `typecheck-final` exit 0 (99.83% Node and 100% Client); `lint-rerun`, `format-final`, `build-final` and `archive-rerun` exit 0 (1 archive witness). The generated `native` witness was run once against the built G5 path (1/1, exit 0); the subsequent equivalent ordinary-path storage guard cleanup was checked by the final source audit and build, not a second native run. Initial incomplete fixture setup, validation/lint, history append and cadence-test failures are retained; the archive's first `pnpm exec` invocation lacked `npm_execpath`, and the focused `pnpm run test` rerun succeeded. No aggregate, stand, browser or T5 was run by this ticket. Status remains for the coordinator.

### G5 review corrections — 2027-01-01 UTC

| Rule | Owner and focused evidence |
| --- | --- |
| D6/Q1/T4; [exact replay](../../../docs/contracts/conventions.md#L389), shared copies, no extra recovery or terminal retry | `draft-autosave.ts`: mounted `draft-save.test.tsx` commits the first answer before losing its reply. It checks two literal identical requests, one durable write before replay acknowledgement, the latest input (including reverting to the original empty value) in both copies, nonblocking Next during replay, and the next request at revision 1. Timing, readiness, admission, real conflict, known failure, hide and close retain their existing mounted witnesses. |
| D5/D6/T4; current semantic edition is authority; presentation, retained and historical surfaces are not | `draft-autosave.ts`: mounted foreground sequence writes v1, queues a later v1 edit, leaves, then opens v2. The late v1 reply releases the common lane without sending another v1 write or overwriting v2; v2 alone proceeds with its own revision. The adjacent presentation/semantic reread case keeps edits on presentation changes and fences a retained older form on semantic change. Historical material is not adopted as an editable surface; no earlier-answer UI was added. |
| D5/T4; failed addressed slot is not absent, but a stale read does not supersede local work | `draft-autosave.ts` and `library/window.ts`: ordinary Next/return renders an empty field and exact «Сохранённый ответ не читается» instead of the formerly readable answer, with no pending save. Mounted rereads while dirty, and before/during a write but returned after its acknowledgement, do not erase the input. Reading/Continue passes read-time write evidence; cached presentation alone is not proof of new damage. |
| D4/D5/T2; [newer form/check refusal](../../../docs/contracts/exercises.md#L45) gives the course address only for `saveDraft` | `step-snapshot.ts`: the typed save service over the temporary publication snapshot in `step-snapshot.test.ts` checks both newer rows, with exact course entity and ID and no draft access or event. Ordinary `getStep` still returns the exact edition address for both; known damage remains edition-specific. |
| D4/T2–T3; preservation and scope | `learner-record-generation.test.ts` and `mark-studied.test.ts` advance only the independent future `set_aside_records` fixture to v7. Generation 1–20 digests, real v6 and historical rows, unknown-acknowledgement fences, and Host root are unchanged. `course-write-scope.ts` gives Reading's existing shared structural port a neutral name; draft, last place and mark still use the same native queue. |

- **Receipts:** `.local/task-runs/dsh-learn-roadmap-12/g5-06-corrections/` contains UTC, command, base/head `58d07e48f3c809b2f0029f1f87cb2c51beaa5b7c`, source/test patch fingerprint `de74f633a6a0e7968ebfb257b43416e4ddbefaa4`, stdout, stderr and exit. `red-replay-built`, `red-edition`, `red-unreadable`, `red-host` exit 1 on the asserted defects (3, 1, 1 and 5 failures respectively). Preparation/import, assertion wording and ESLint failures and their reruns are also retained.
- **Final focused checks:** `tests-checked` (`pnpm exec vitest run --project client --project node` with the 11 affected paths in its receipt) 361/361, exit 0; `format-checked`, `lint-checked`, `typecheck-checked` exit 0 (99.83% Node, 100% Client type coverage). `lcov-checked` measured the same 361 passing tests, with LCOV in `lcov-checked/lcov.info`. The whole-file focused coverage invocation exited 1 against the unchanged 100% branch threshold (1282/1345, 95.31%); `branch-audit-checked` verified **42/42 changed-line branches** (36 autosave, 2 window, 4 Host projection), exit 0. This is measured focused evidence, not an aggregate pass. No activation, aggregate, stand/browser, T5 or G6 was run; Status unchanged.

### G5 D5 presentation reread follow-up — 2027-01-01 UTC

| Rule | Owner and focused evidence |
| --- | --- |
| D5/T4: an accepted current `getStep` draft failure clears a clean form even when its presentation changes | `library/window.ts` supplies the fresh addressed reply separately from the retained material; `draft-autosave.ts` requires the same current semantic edition, an unwithdrawn target and unchanged write evidence. Selecting the retained presentation does not readopt its cached value. The mounted case in `draft-save.test.tsx` observes the previously readable answer become empty with the unreadable notice, the old material and route remain, and no placeholder write. The existing dirty and before/during-save cases now race the same presentation-plus-failed reply and keep the new input. The existing semantic-change case retains its older input. |

- **Receipts:** `.local/task-runs/dsh-learn-roadmap-12/g5-06-followup/` records UTC, exact commands, stdout, stderr and actual exits. Base/head before the patch: `682d9ef6f8a840771c4dce0af57cff09db694549`; source/test patch fingerprint: `7d88ae8da7d7c3af1cd4d1716886af7a29da8c5a`. The focused `red` case failed on the retained old answer (exit 1). `green-checked`: `pnpm exec vitest run --project client tests/client/draft-save.test.tsx`, 24/24, exit 0. `format-checked`, `lint-checked` and `types-checked` exit 0.
- **Coverage:** `lcov-checked` also ran 24/24; it exited 1 against the unchanged whole-file floors (42.69% branches) because only the mounted draft seam was run. `branch-audit-checked` measured 12/13 changed-line branches (11/11 autosave; 1/2 window). The missed branch is the existing removed-target predicate moved to `withdrawnStep`; the preceding correction's LCOV covers both arms at the old `window.ts:2621` (1394 and 14 hits). No aggregate, activation, stand/browser, T5 or G6 was run. Status unchanged.

### G5 D5 retained-draft cache fence — 2027-01-01 UTC

| Rule | Owner and focused evidence |
| --- | --- |
| D5/T4: retaining material after a refusal or transition is not evidence that its cached draft can replace local state | `draft-autosave.ts` only adopts a displayed slot into an existing entry when the view is current, has no retention notice and has not been withdrawn. The mounted presentation-plus-failed scenario in `draft-save.test.tsx` now independently continues through either a semantic-version or a `record-newer` fence. Each keeps the form empty and read-only with the relevant notice, keeps the displayed material and sends nothing. The existing latest-read, typed-input, racing-read and acknowledgement cases still pass. |

- **Receipts:** `.local/task-runs/dsh-learn-roadmap-12/g5-06-cache-fence/` contains UTC, commands, stdout, stderr and exits. Base/head before the patch: `c121eaff238b0c5723afa37cf3a7128a3fa560ab`; source/test patch fingerprint: `18fd5a2acafbe1beb08db751c5eb0469338f4d40`. `red` reproduced stale text in both fence cases (exit 1). `green` (`pnpm exec vitest run --project client tests/client/draft-save.test.tsx`) passed 25/25, exit 0. `lcov` and `branch-audit` exit 0: 6/6 changed-line branches, 122/122 across `draft-autosave.ts`, with unchanged thresholds. `format`, `lint` and `types` exit 0. No aggregate, activation, stand/browser, T5 or G6 was run. Status unchanged.

### G5 independent review disposition — 2027-01-01 UTC

- **Standards:** two major findings (one-window conflict after lost acknowledgement and two stale
  future-format witnesses) and one minor naming finding. The original reviewer closed them on
  `682d9ef6` and accepted the affected lines in `c121eaff` and `7325bd7f`. The exact replay resolves
  before newer edits, v7 witnesses still test a future format, and the neutral scope type adds no queue.
- **Spec:** three major findings (exact retry, superseded edition fence and accepted unreadable
  readback) plus the minor course-refusal address. The original reviewer closed the last unreadable
  readback case on `7325bd7f`, including retained presentation followed by newer-format or version
  refusal. No blocker remains and neither conflict-choice nor earlier-answer UI was added.
- The pre-review activation on `58d07e48f3c809b2f0029f1f87cb2c51beaa5b7c` passed once on the owned
  disposable 43180: archive `dsh-learn-72160c396668.tgz`, startup and status exit 0, HTTP 401 without
  authentication, ordinary stop exit 0, port free afterward. Host entry, manifests and dependencies
  did not change in the corrections; no second activation, browser, model, fixture launch or T5.
  Task-tree receipts: `.local/task-runs/dsh-learn-roadmap-12/g5/{activation,focused,corrections,followup,cache-fence}/`.

### G5 full-check witness correction — 2027-01-01 UTC

- The first locked full check at `14a9ca966f5e418b5ec38052e020c325860c10c6` exited 1 after 3916 passed and 3 skipped: the sole missing branch was `agent-course-snapshot.ts:220` (`14986/14987`), before the offline stage. The original `g5/aggregate/full.*` receipts remain unchanged.
- D4/T2: the existing `course-agent-host.test.ts` witness for reporting damaged marks without exposing private data must encounter an owned future preservation row. Generation 20 now recognizes v6 for a different record family, so the incompatible v6 `studied_marks` tuple was classified as damage with unproved ownership and did not reach the future-record skip. Only this fixture literal changed, v6 to v7; both historical tuples and all assertions, including the no-raw-data assertion, remain unchanged. No production code, generation or threshold changed.
- `.local/task-runs/dsh-learn-roadmap-12/g5-06-gate-fix/` records UTC, exact commands, checked head and patch identity (`783e8c96ded5d44af1b69de8e984076dcf785045`), stdout, stderr and exits. Both focused instrumented runs passed the one selected source test and exited 1 on the unchanged whole-file floors. `branch-delta` exited 0: exact LCOV `BRDA:220,18,0` went from 0 to 1 hit (whole-file branches 53/123 → 54/123). The same focused test without instrumentation passed, exit 0. No second aggregate, stand, browser or T5 was started by this correction; Status unchanged.

### G5 resolved — 2027-01-01

- Both original reviewers accepted `6e04d27c`, the witness-only change. The corrected gate on
  `d1c657f85ac456720b1c51d09029f198310cd318` exited 1 on one unchanged knowledge-base timeout;
  3,915 tests passed, three skipped. The case passed separately with the unchanged five-second
  limit. The earlier coverage failure and this timeout retain their separate receipts.
- The locked `pnpm run check` on `3c9531cacef4e9d2e22b3c090dd0226828da10d5`, base
  `61b7aff4f2fdb6e8c0ae70b974e1c0ae8db21862` (05:46:34–05:50:57 UTC), exited 0. Typecheck, lint,
  format and build passed; 3,916 tests passed, three skipped; branch coverage 100% (14,987/14,987);
  all 174 offline stand tests passed. The previously timed-out case passed in 4,804 ms under
  the full check. Receipts and LCOV: `.local/task-runs/dsh-learn-roadmap-12/g5/aggregate/`.
- Only closeout documentation follows the checked head. No G6, checking, Submit or T5.

### Step 6 native reading witness correction — 2027-01-01

| Obligation | Owner and witness |
| --- | --- |
| D1–D6 / T5: real activity, draft and scope | The existing board-free Russian Playwright branch observes only exact expected Learn writes. Keyboard input begins before a native chat/workspace switch; acknowledge the edits and read back the exact step, draft revision, recent lesson and outline choice, with unchanged completion, points, progress and attempts. |
| T5: exact unavailable fixture chat and profile continuity | Only the explicitly selected initial Russian sample imports two named synthetic chats through the public Host session/agent/workspace owners; the existing fixture writer publishes and confirms one strict link to the Python course. The browser archives that exact inactive chat, verifies the retained chat and roster, exercises Continue, then uses ordinary positive retirement and `start --port 43180` without fixture activation to verify the same profile. This is an archive/unavailability witness, not physical deletion. |
| T5: course-list Axe diagnosis | The existing strict assertion still rejects both violations and undecided checks. Only the course-list `color-contrast` summary gains bounded, allowlisted node categories, known reason, paint and numeric geometry. No node is removed and no product UI, criteria or thresholds change. |

- **Focused receipts:** `.local/task-runs/dsh-learn-roadmap-12/t5-corrections/` in the correction worktree. `focused-checked` is the two existing stand helper files, 33/33; `typecheck-checked` (99.83% Node and 100% Client), `build-checked`, `lint-checked`, `format-checked`, and `keyboard-final` (lint and format for the final caret-position follow-up) exited 0. The first type/lint failures and subsequent reruns are retained separately. The checked patch fingerprint before this documentation note is `b5ac4eaf7c478917c6c488221e21f70097646ae7` on `35cc9dc47529076a7fe24a77726915edb047d39d`; no locked aggregate, stand, browser or model was run here.
- **Live prerequisites:** a fresh initial owned Russian sample on 43180, selected by the existing `russian-design-batch` and `native-material-only` values and Russian design port 43180. The initial fixture refuses to replace an already published course or reuse the second fixture directory. No reset, sample activation or reseed occurs across the scenario's own restart. The coordinator owns the same-reviewer recheck, corrected locked gate and separate T5 retry.

### Step 6 targeted review repair — 2027-01-01

- **Admission:** the exact named Russian sample on the owned Linux port 43180 without a model must have no prior disposable data directories before installation or namespace preparation. Setup commands, no-sample restart, other variants and nonexact selections do not carry the synthetic opt-in into the launcher. Only the named fixture entry can pass it to the native synthetic chat writer.
- **Observations:** record the native witness only after closing the scoped operation observer; require zero exit, no signal and no spawn error for both CLI actions. The receipt is evidence only with Playwright exit 0. Keyboard input before and after the workspace/chat switch does not establish that the first write was still unconfirmed at that switch. The course-list Axe diagnostic identifies compact-row, full-row and recent-card Continue separately without changing the audit verdict.
- **Focused receipts:** `.local/task-runs/dsh-learn-roadmap-12/t5-corrections/review-repair/`. `red` reproduced both admission failures (exit 1); `green` passed both cases, `focused` passed 51/51 in the three affected offline suites, and scoped lint, format and typecheck exited 0 (99.83% Node / 100% Client). Checked patch `8f5103ae5ca502e1d7b69c260b3d2c2f5fcd30cd` on `a105a0fb19956a5de61ed8161fda2240430f19b0` before this note. No stand, browser or locked gate was run.
