# 07: Verify choice on the shared Russian fixture

**What to build:** Make the agreed choice exercise states reproducible on the canonical Russian fixture, so the existing product check can compare the actual panel to the exact boards and verify scenario 7 through one real composed route.

**Blocked by:** 06, DSL-12.

**Status:** resolved

## Inputs and boards

- Wait for DSL-47 only for actual overlapping fixture/composition paths, not for unrelated work. The four originals below are required for their product comparisons, not for writing the fixture.
- [Spec G, acceptance trace and testing](../spec.md#L78-L102), [PRD scenario 7](../../dsh-learn/prd.md#L439), [Task criteria and tests](../../dsh-learn-roadmap/issues/21-choice-exercises.md#L169-L184), [fixture ownership](../../dsh-learn-roadmap-79/spec.md#L26-L29), [design acceptance](../../../docs/agents/design-acceptance.md#L7-L49) and [disposable stand rules](../../../docs/agents/task-runs.md#L55-L68).
- [Exact archived state/width/path matrix](../map.md#design-evidence): 34 originals, C-03/C-13/C-16, and four missing 1440 `task-fetch` originals. S5 outline shown `78092807-2bb1-80e8-8008-f34737c9fbe3`, hidden `78092807-2bb1-80e8-8008-f34739555629`; S6 shown `78092807-2bb1-80e8-8008-f347352f1985`, hidden `78092807-2bb1-80e8-8008-f34736c24aad`. Use exact retained PNGs or the existing batch method for **only** these IDs. Preserve board composition, caption and action locations, not the prototype footer or the historic Send-button spinner. No redesign, substitute width or duplicate export.

## Expected file writes after the gate

- Extend the existing `tests/fixtures/sample-course/{reading-fixture.ts,russian-reading-data.ts}` owners after reconciling DSL-12, without changing production or existing unrelated fixture paths. Change the existing `scripts/stand/sample-course.ts` selection only if the confirmed fixture needs it; no separate fixture launcher or traffic simulator.
- Use the existing native fixture witness in `tests/integration/reading/sample-course.test.ts` and the established reading route in `tests/e2e/{russian-design-reading.ts,stand.spec.ts}` where the agreed scenario needs it. Exact artifact captures/logs stay in the ignored Task receipt directory, not in Git. The permanent batch exporter is separate maintenance, not a file write or dependency of this ticket.

## Acceptance criteria

- [x] The existing fixture produces the agreed CHOICE and C-13 scenario data without changing unrelated cases, with real mounted choice flows and role-correct feedback available for product comparison. Test-only states never become a production API.

### Separate product acceptance (T5)

- [ ] The existing real product route observes correct/partial/wrong and zero-point success, known check failure, lost response and restart. The result is counted once; draft/order and prior best survive, and empty input leaves confirmed progress and Next unchanged.
- [ ] The final comparison uses the exact indexed width/state pairs including the four 1440 loading originals, or marks their exact witness as outstanding rather than substituting another state. Check short/long pending and retry, stable Next/selection, keyboard focus and disabled/error states in the prescribed Base and Claude Style Light/Dark; keep meaningful 3:1, existing axe and page-error requirements.

## Evidence

Use the existing focused fixture readback for the ticket and the [later standard product check](../../../WORKFLOW.md#product-check) for the actual mounted panel, paired originals, transitions, axe and output. The coordinator performs each corrected group's aggregate once under the [approved route](../../../WORKFLOW.md#required-checks); no duplicated live check in implementation and no extra suite. At the product step use only the assigned, verified disposable port. The four originals are not verified; see the reconciliation below.

## Comments

### G5 reconciliation of deferred design originals

- PR195's [canonical runner](../../../scripts/penpot-export/run.py) is present on the integrated base. The four exact 1440 `task-fetch` IDs in Inputs are the only candidates. Read-only reconciliation found no retained PNG in the prescribed archive or Task evidence; the preparation register marks all four missing. Earlier one-board calls timed out or encountered a suspended editor and produced no files. The receipts available for this Task do not prove which requests reached the editor. A further search of the authorized current-session evidence timed out and supplied no proof of non-submission.
- **0/4 originals verified; 4/4 excluded because the previous outcomes are unknown.** Per the [runner's reconciliation rule](../../../docs/agents/design-acceptance.md#export-board-originals), no batch manifest was submitted and no editor, browser or export was started. Do not retry without reliable receipt evidence of non-submission or reuse anything other than an exact verified original. These four comparisons remain outstanding; do not substitute other widths or call them a pass. Fixture preparation can proceed; actual product observation remains a separate step.

### G5 fixture implementation evidence

| Rule | Owner on failure | Focused witness |
| --- | --- | --- |
| Use the existing Russian sample and preserve surrounding lessons and the DSL-12 draft | [Fixture data](../../../tests/fixtures/sample-course/russian-reading-data.ts), [fixture writer](../../../tests/fixtures/sample-course/reading-fixture.ts) | [Native fixture](../../../tests/integration/reading/sample-course.test.ts): same library/lesson counts, slots 3/4/6 for S5/S6/zero and existing slot 5 for text draft. Only the exact condition expected by the competing-step test changes at slot 3. |
| Exact and partial results, extra-choice refusal of points, zero-point success and empty input | Same fixture and existing native course owner | Native fixture reads the ordered public form, verifies correct/partial/wrong and zero-point outcomes, checks prior best, unchanged threshold and Next, and no attempt/progress change on empty input. |
| Formal failure spends no attempt; persisted checking resumes with the same ID and order | Same native test and existing temporary SQLite opening | A test-local missing pinned check yields confirmed `failed` without spending an attempt; a withheld result followed by a fresh native Host on the same SQLite restores one attempt, variant, order and draft. Not a live network/restart witness. |
| Reuse the board-free Russian batch for the later native browser scenario | [Existing route](../../../tests/e2e/russian-design-reading.ts) and [stand spec](../../../tests/e2e/stand.spec.ts) | Playwright discovery only, one selected case under the exact selector. No browser, paired capture or actual product result in G5. |

- Code `1922daee2f4901fee7ff9d473474ce72c650124f`, parent `fd88962e161b53e39c9b43800d6568be7adc2c75`, main `ebd2721644829b395023e1e80d2d972f12a66f0f`. Only five fixture/test paths changed. Native fixture 10/10, affected native consumers 3/3, offline sample/launcher checks 29/29, and Playwright discovery exited 0. Typecheck, full lint, build, format, whitespace and commit checks passed. Exact commands, first failures/reruns, owner and requirement tables: `.local/task-runs/dsh-learn-roadmap-21/g5/07/`.
- No production API, mount, manifest, launcher or dependency change; no activation required. Actual product observations, including HTTP loss/restart, formal failure, short/long pending and visual/theme evidence, are not established by the native fixture or discovery run and remain for T5.

### G5 first review

- Both axes found a major defect in the prepared route: the single-choice and zero-point form must be located by `radiogroup`, not `group`. The mounted form owns that role; Playwright discovery does not exercise the locator. The multiple-choice role remains `group`.
- Standards also found that opening the same SQLite proves recovery, but seeing `checking` alone does not prove that the exact graded write was withheld before closing. Witness the targeted write interception explicitly. Spec confirmed the fixture slots, confirmed progress and next-step checks, and the cleared boundary between offline recovery and the pending live T5 checks.

- First locked aggregate `e8d16a09eaac893763150114eb674d9481bceb3d` on main `ebd2721644829b395023e1e80d2d972f12a66f0f` exited 1: types, lint, formatting and build passed; test stage returned 4,174 passed, three skipped and one timeout at the existing 5-second limit in the unchanged knowledge-base native large-corpus case. No full coverage or offline stand-helper result was reached. First logs are preserved separately in `.local/task-runs/dsh-learn-roadmap-21/g5/aggregate-first.{meta,stdout,stderr,exit}`. Do not edit the unrelated test or raise its limit. Recheck the corrected integrated candidate with the same gate and reduced test concurrency if needed.

### G5 correction at `291272db`

- The later browser route now selects `radiogroup` for single and zero-point choice, and still selects `group` for multiple. The existing mounted role checks passed 9/9. The route itself remains unrun.
- The native recovery witness now observes the intercepted graded write for the exact ID before closing and reopening the same database. The inverse-ID control failed at that assertion as expected; the corrected native fixture passed 10/10. Scoped lint, formatting, whitespace and commit checks passed. Exact commands and separate red/green receipts: `.local/task-runs/dsh-learn-roadmap-21/g5/corrections/`. No change to production or test limits.
- The same Standards and Spec reviewers closed their G5 findings on the targeted `e8d16a09..291272db` diff without rerunning the matching focused evidence. The corrected locked gate on `0c8be150d69c96b437a8d3747ec4e79dfc67b7e0`, main `ebd2721644829b395023e1e80d2d972f12a66f0f`, exited 0 with one worker after the earlier two-worker timeout. Types, lint, formatting and build passed; 4,175 Node/Client tests passed in 172 files, three skipped, branches 16,532/16,532 (100%); 183 offline stand helpers passed in nine files. Exact command, forecast, outputs and exit are retained in `.local/task-runs/dsh-learn-roadmap-21/g5/aggregate-corrected.{meta,stdout,stderr,exit}`. Test timeouts, thresholds and scope were unchanged.

### Whole-Task review at `ebd27216...0c8be150`

- The final Standards review found that the earlier choice-variant issue and draft paths still require numbered-course-change eligibility. When startup cannot remove an unpublished numbered change, [the persistence contract](../../../docs/contracts/entities/persistence.md#порядок-при-старте) permits studying the prior published course. The current native recovery witness pre-issues the choice variant and checks only submit/resolve in the recovered opening, so it does not exercise first issue or draft save/reset on that opening. This concerns production work from 04, not the fixture or locator correction in 07.
- **Standards, major:** a refreshed same-version step with a newer presentation preserves the previous `exercise` object; the choice read has an identity guard that discards the newer outcome. This can leave stale best points after another window grades an answer, even as the program shows a newer result. [The reading contract](../../../docs/contracts/reading.md#открытый-шаг-после-изменения-курса) requires refreshing confirmed learning facts without silently replacing the shown material or its presentation pin. The Standards minor finding is duplicated edition proof in the Host reading and submission paths; any consolidation must preserve replay precedence.
- **Spec, major:** while the panel is checking a confirmed submission, a competing window's newer saved draft can replace its locked selection and option order. Retain the checked snapshot during that check, without discarding the other window's draft. A reset also uses checking copy despite not starting a check. The ordinary pre-send panel omits the unlimited-attempt notice (EX-04). These concern production panel work in 06.
- **Spec, major:** after two definite result-write refusals the current Host leaves the submission checking until a restart, even if the store becomes ready before then. [Task 21](../../dsh-learn-roadmap/issues/21-choice-exercises.md#contract) calls for keeping the unconfirmed result and retrying, but the five-second interval is a proposal and [Spec E](../spec.md#e--native-submission-status-attempts-and-recovery-after-dsl-12) does not authorize a new timing policy. This is a question for the Host completion path from 05; no retry of an unknown acknowledgement or weakening of the confirmed-write rule was requested.
- The passes on fixture preparation and the G5 aggregate do not close these production findings. Keep 07 at `ready-for-agent` and the map at 6/7. No earlier ticket, runtime code or full-gate limits were changed at this step. Both fresh reviewers used the matching receipts without starting any runtime checks, editor or stand. Their targeted rechecks are pending scope approval and corresponding fixes, not another full review.

### G5 confirmed — implementation and final review

- The [whole-Task receipt](../../dsh-learn-roadmap/issues/21-choice-exercises.md#g5-confirmed) records the approved correction, the 04 and 06 regressions, and the 05 exact one-retry boundary. The same final Spec and Standards reviewers closed their blocking findings on the combined candidate `4ccbb9465d21296291f68f8e85bb1ca0bdbba829`. The fixture, later browser route and original-export evidence were unchanged by that correction.
- The final locked aggregate on that candidate, base `ebd2721644829b395023e1e80d2d972f12a66f0f`, exited 0: 4,187 passed, three skipped, 16,551/16,551 branches, 183/183 offline stand helpers. This resolves implementation at 7/7. Actual live HTTP loss/restart, known formal failure, short/long waits, visual/theme, axe and page-error witnesses are still T5. Four exact 1440 originals remain unverified; no retry or substitute.

### T5 owner disposition

- 2027-01-02 11:32:47 MSK (08:32:47 UTC) — **«Да, принять и перенести».** The owner accepted the confirmed live and offline DSL-21 evidence, not the unchecked parts of the criteria. See [the Task receipt](../../dsh-learn-roadmap/issues/21-choice-exercises.md#t5-owner-disposition). The real choice and lost HTTP reply witnesses passed; the 640 px client delivery check did not measure server checking.
- **Unverified live:** own-process restart during confirmed `checking` with one outcome; genuine terminal formal failure without a spent attempt; short and long server-side checking with retry and unchanged choice and Next; saved unsent choice and order across live reload/restart. SQLite and mounted coverage are not substitutes. These functional limitations are not transferred.
- All exact CHOICE visual pairs and theme, contrast and focus checks transfer to the [existing DSL-86 handoff](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#dsl-21-choice-visual-handoff). Both sets of four (contradictory 640 px references and the missing 1440 px loading originals, 0/4) remain unverified. No retry of unknown prior exports and no substitute. The mixed live and visual checkboxes above stay unchecked, and neither the scoring nor the verified fixture changes.
