# 04: Explain Host feature and shared control flow

**What to build:** Make confirmed Host feature and browser-safe shared decisions understandable without changing returned outcomes, confirmed events or shared contracts.

**Blocked by:** [01: Baseline the documentation policy](01-baseline-documentation-policy.md).

**Status:** resolved

**Screens, state IDs, boards:** None; see [spec traceability](../spec.md#prd-and-screen-traceability), lines 63–68.

## Inputs and edit boundary

- [Spec](../spec.md), D3–D4 and interface tests, lines 35–36 and 51–52; [Task preparation](../../dsh-learn-roadmap/issues/88-explain-complex-code.md#preparation), lines 78–80; [shared mechanisms](../../../docs/ARCHITECTURE.md#shared-mechanisms), lines 87–96; [What to test](../../../AGENTS.md#what-to-test), lines 68–76; 01's Host feature and `src/shared` path/range assignment, excluding common `host/storage`.
- Starting source candidates and expected edits only for confirmed findings: [content publication](../../../packages/learn/src/host/authoring/service/publish-course-content.ts), lines 15–79, and [library change delivery](../../../packages/learn/src/host/library/events/index.ts), lines 47–101. Use 01's concrete paths and ranges for any other bounded Host/shared edit. Preserve the existing publication explanation where it already covers the boundary.
- Use [publication outcomes](../../../tests/host/authoring/confirmed-publication.test.ts), lines 44–103, or [library cursor and replay regressions](../../../tests/host/library/library-changes.test.ts), lines 129–160, as applicable. Edit the adjacent regression only to cover a demonstrated gap, plus this ticket's outcome. Planning budget: under 12 KB of documents, about 4–5 code inputs, 150–250 lines across at most 6 files.

## Acceptance criteria

- [x] Each assigned finding is simplified, explained or individually justified; docs give the reason and do not duplicate the type or branch names.
- [x] Preserve write acknowledgement and release before any confirmed event, outcomes on refusal/unknown status and cursors/error contracts wherever affected; preserve browser-safe dependency direction.
- [x] A necessary test exercises the affected first-party outcome at the existing boundary, not the library or shared runtime in isolation.
- [x] Report checked and untouched paths separately; make no changes to Client, common storage or unrelated workflows.

## Comments

- 2026-12-28 — Resolved 04's approved scope. The original Standards and Spec reviewers confirmed the five corrected JSDoc blocks in `b8cc7c5e4dc5583537918cd7f19068ec723990ee`. Both required corrected checks passed, including the archive that ships `src/host/rpc.ts`. The nine DSL-14 findings stay held with their original coordinates; see [group 2 handoff](../map.md#group-2-completion-and-handoff).

### Disposition at the original locations

All 98 `jsdoc-length/require-jsdoc` reports in 62 paths from [the baseline map](../map.md#baseline-assignments-for-dot) were inspected. Locations and held callable ranges below use the original lines, before comment insertions. **E** means explained in a JSDoc block; **H** means held for overlap with DSL-14's published plan (`5c57a01c6c7c69e5a72e693c0e65beea44fbd243`), not an exception or an accepted final-rule outcome. Totals: 89 E, 9 H, 0 simplifications, 0 proposed exceptions. No executable source or tests changed; moving or splitting the reviewed branches would not remove a responsibility or a demonstrated defect.

#### 04-A — Authoring write and confirmation

- E `packages/learn/src/host/authoring/service/change-course.ts:12` — announcement happens outside course ordering; an observer cannot revoke a confirmed revision.
- E `packages/learn/src/host/authoring/service/change-course.ts:13` — pre-admission cancellation has no revision to announce; after release, the write result stays authoritative.
- H `packages/learn/src/host/authoring/service/update-course.ts:169` — `publishUpdate`, original 169–204, intersects DSL-14's 175–233 active preference resolution and numbered publication.
- E `packages/learn/src/host/authoring/storage/bind-authored-publication.ts:40` — recovery supplies eligibility and the same fenced writer owns preparation, authority and readback.
- E `packages/learn/src/host/authoring/storage/course-update.ts:40` — initialize an absent override row but never replace an unreadable one; preserve unrelated facts and overrides.
- H `packages/learn/src/host/authoring/storage/course-update.ts:98` — `bindPreparation`, 98–132, lies inside DSL-14's 78–145 deciding-publication reuse, including icon retirement on acknowledgement.
- E `tests/host/authoring/confirmed-publication.test.ts:12` — separately controllable write acknowledgement and scope release expose premature invalidation; fixture behavior unchanged.

#### 04-B — Authoring deletion decision and cleanup

- E `packages/learn/src/host/authoring/service/decide-course-deletion.ts:182` — capture the shown question binding before waiting, rather than taking identity or offered choices from the response.
- E `packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts:46` — readable authority is the course row; damaged authority requires a separate answer and exact proof.
- E `packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts:110` — prior proof is not continuing authority: revalidate before later effects and retain uncertainty when a failure cannot be written.
- E `packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts:190` — remove the deciding row last so interruption leaves proof to resume from.
- H `packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts:289` — `prove`, 289–313, intersects DSL-14's 242–302 prior-generation cleanup binding and uncertainty fence.
- E `packages/learn/src/host/authoring/storage/course-deletion-decision.ts:69` — keep offered and selected sessions distinct so the recorded answer retains what consent covered.
- E `packages/learn/src/host/authoring/storage/course-deletion-decision.ts:122` — do not substitute a confirmation for readable course authority or trust competing damaged-authority candidates.
- E `packages/learn/src/host/authoring/storage/course-deletion-decision.ts:181` — compute the proof for the new deciding row, not for the prior preview row.
- E `packages/learn/src/host/authoring/storage/course-deletion-decision.ts:208` — the acknowledged answer is the sole inventory delta excluded from comparison and a course write acknowledgement still decides.
- E `packages/learn/src/host/authoring/storage/course-deletion-decision.ts:292` — the verified answer slot can decide for damaged authority without rewriting the damaged row.
- E `packages/learn/src/host/authoring/storage/course-deletion-decision.ts:318` — keep the recorded answer when a later refusal prevents the deciding write; do not treat it as deleted.
- E `packages/learn/src/host/authoring/storage/course-deletion-inventory.ts:147` — occupied metadata may still be referenced without bytes; opaque or newer foreign data cannot prove it is unreferenced.
- H `packages/learn/src/host/authoring/storage/course-deletion-inventory.ts:255` — `takeScope`, 255–287, intersects DSL-14's 255–307 predecessor proof work. Its separate 386–459 inventory binding has no assigned report and is also untouched.

#### 04-C — Authoring agents and tools

- E `packages/learn/src/host/authoring/storage/course-agent-records.ts:36` — opaque future payloads remain uninspected, but stable owner and address evidence must agree. Independent of DSL-14's 94–132 profile contract work.
- E `packages/learn/src/host/authoring/storage/course-conversation-links.ts:117` — separate deletion authority overrides readable links and authority before exposing effects in the active scope.
- E `packages/learn/src/host/authoring/tools/course-question.ts:69` — numbered labels disambiguate equal titles; preserve the caller conversation and verify the selection against the exact offered labels.
- E `packages/learn/src/host/authoring/tools/read-course-icon.ts:59` — the initial workspace and permitted target are not proof that the same target was read.

#### 04-D — Host composition and RPC

- E `packages/learn/src/host/index.ts:138` — file use and published reads must share one opening; closure invalidates an otherwise successful asynchronous result.
- H `packages/learn/src/host/index.ts:209` — `composeCourseAgent`, 209–293, is inside the reserved 209–328 wiring for draft tools, deletion and preferences.
- H `packages/learn/src/host/index.ts:296` — outer `assembleStore` factory, 296–374, intersects the reserved 209–328 earlier inventory/recovery binding. The separate mount wiring at 377–485 is untouched.
- E `packages/learn/src/host/index.ts:329` — independent `service` method at 329–372 binds eligibility only after recovery; its comment does not change or document the reserved wiring.
- E `packages/learn/src/host/rpc.ts:79` — stable entity details and codes keep step/source recovery independent of localized wording.
- E `packages/learn/src/host/rpc.ts:130` — Host-only calls resolve each store opening anew; construction cannot retain readiness.
- E `packages/learn/src/host/rpc.ts:212` — broken program dependencies map to unreadability of the addressed course, not absence.

#### 04-E — Library read models and query

- E `packages/learn/src/host/library/model.ts:146` — passing changes section, not necessarily continuation; the latter also depends on progress and diagnostic state.
- E `packages/learn/src/host/library/service.ts:72` — default library grouping and creation floor differ from explicit activity ordering before stable paging.
- E `packages/learn/src/host/library/service.ts:128` — validate before storage and clamp against the filtered snapshot, not the total inventory.
- E `packages/learn/src/host/library/storage/authored-course-draft.ts:24` — repeat identity may reuse a record; another key cannot adopt an occupied address and staging does not publish.
- H `packages/learn/src/host/library/storage/course-list.ts:246` — `capture`, 246–274, overlaps DSL-14's 248–274 handling of unreadable profile data. The separate 369–417 agent-list composition is untouched.
- E `packages/learn/src/host/library/storage/course-list.ts:291` — addressed lookup checks independently acknowledged deletion before an authority row that may not be readable.
- E `packages/learn/src/host/library/storage/current-course-program.ts:85` — continue inspecting proved pointers after damage because a newer-format diagnostic can take precedence.

#### 04-F — Library delivery and tools

- E `packages/learn/src/host/library/events/index.ts:99` — an opening establishes the cursor basis; an open reader must reconnect after eviction rather than miss changes by jumping to the head.
- E `packages/learn/src/host/library/tools/course-requests.ts:212` — `requestBoundary` (212–241) derives shape without weakening strict pre-dispatch decoding. The variant and validation hunks at 61–110 and 167–207 are untouched.
- E `packages/learn/src/host/library/tools/course-tool-answer.ts:164` — the discard reply retains its applied/not-applied state in the first bounded reply. `discard` (164–192) is independent of the reserved list, write and continuation framing at 127–163 and 194–224.
- E `packages/learn/src/host/library/tools/course-tool-error.ts:136` — safe retry guidance uses allowlisted details rather than exposing addresses or storage diagnostics.
- H `packages/learn/src/host/library/tools/register-course-tools.ts:114` — `tool`, 114–169, intersects DSL-14's 114–168 native invocation capture and validation wrapper; 189–306 registration also remains untouched.

#### 04-G — Materials source flow

- E `packages/learn/src/host/materials/service/source.ts:155` — exact publication proves a reference, not continued retention across asynchronous excerpt and copy verification.
- E `packages/learn/src/host/materials/storage/source-snapshot.ts:216` — only managed result bytes become fragments; propagate cancellation instead of projecting it as corruption.

#### 04-H — Runner changes and restoration

- E `packages/learn/src/host/practice/service/runner/change-coordinator.ts:20` — restore receipts without treating recovered changes as live operations.
- E `packages/learn/src/host/practice/service/runner/change-coordinator.ts:35` — check repeat identity before current admission and retain the slot through terminal persistence.
- E `packages/learn/src/host/practice/service/runner/change-observation.ts:17` — late progress cannot change a terminal receipt, including after stop.
- E `packages/learn/src/host/practice/service/runner/change-state.ts:40` — replace only missing or readable state and confirm the exact bytes at the final address.
- E `packages/learn/src/host/practice/service/runner/restore-runner-state.ts:8` — publish only confirmed profiles and retain a fence for an uncertain create across restart.

#### 04-I — Runner check exchange and result

- E `packages/learn/src/host/practice/service/runner/check-output.ts:20` — a bounded diagnostic prefix is displayable, but a truncated or unframed report cannot establish an outcome.
- E `packages/learn/src/host/practice/service/runner/check-profile-scope.ts:14` — a possibly dispatched create retains profile ownership even when confirmation is lost.
- E `packages/learn/src/host/practice/service/runner/check-report.ts:43` — attach report classification to matching lifecycle evidence; a stop request alone does not establish a deadline result.
- E `packages/learn/src/host/practice/service/runner/check-run.ts:7` — a settled promise is not verified inactivity, so cleanup holds an independent admission fence.
- E `packages/learn/src/host/practice/service/runner/client-exchange.ts:5` — stay on the installation-local socket and do not parse a body rejected by its status.

#### 04-J — Runner container and profile controls

- E `packages/learn/src/host/practice/service/runner/container-run.ts:29` — termination proof, not successful removal, releases the check slot.
- E `packages/learn/src/host/practice/service/runner/container-settings.ts:16` — caller ceilings tighten the profile only; installation and run marks allow exact reconciliation.
- E `packages/learn/src/host/practice/service/runner/container-stop.ts:30` — observed start and exit bound real runtime independently of attachment settlement.
- E `packages/learn/src/host/practice/service/runner/profile-controls.ts:38` — confirm the result and recheck the admitted engine platform before recording a control.
- E `packages/learn/src/host/practice/service/runner/runner-profiles.ts:12` — report interpretation and container launch must share the exact pin; retain separate limits for output volume and report bytes.

#### 04-K — Runner check allocation and cleanup

- E `packages/learn/src/host/practice/service/runner/docker-check-adapter.ts:32` — classify only complete stderr from a confirmed close, not a misleading truncated prefix or process error.
- E `packages/learn/src/host/practice/service/runner/docker-check-cleanup.ts:4` — an unverified exact-object state is not absence and cannot retire the slot.
- E `packages/learn/src/host/practice/service/runner/docker-check-create.ts:21` — unresolved creation reserves the slot for the same run while ownership is still uncertain.
- E `packages/learn/src/host/practice/service/runner/docker-check-create.ts:42` — recover possible creation by finding and confirming the exact object, never by resubmitting it.

#### 04-L — Runner check observation

- E `packages/learn/src/host/practice/service/runner/docker-check-stop-evidence.ts:24` — inactivity and causal deadline receipt are different; elapsed bounds and exact lifecycle evidence are required to attribute exit to stop.
- E `packages/learn/src/host/practice/service/runner/docker-check-streams.ts:15` — attachment close and Engine state must agree; setup/drain watchdogs do not define runtime.
- E `packages/learn/src/host/practice/service/runner/report-stop.ts:5` — preserve a natural result when a deadline races an exit already known at stop dispatch.

#### 04-M — Runner profile state and removal

- E `packages/learn/src/host/practice/service/runner/profile-state.ts:20` — use freshly observed engine facts for admission and confirmed rather than staged profiles for journaled status.
- E `packages/learn/src/host/practice/service/runner/profile-state.ts:37` — an engine platform change before qualification completes cannot stage a qualification against the old pin.
- E `packages/learn/src/host/practice/service/runner/remove-profile.ts:17` — live checks, removals and recovery share ownership proof and an inactivity fence.
- E `packages/learn/src/host/practice/service/runner/remove-profile.ts:39` — unresolved creation or cleanup prevents confirmation and leaves the profile state intact.

#### 04-N — Reading file access and delivery

- E `packages/learn/src/host/reading/http/course-file.ts:62` — preserve absence, deletion, refusal and unreadability distinctions without returning private cleanup details.
- E `packages/learn/src/host/reading/http/course-file.ts:110` — a material can lose visibility while pulling; recheck before enqueueing bytes.
- E `packages/learn/src/host/reading/http/course-file.ts:150` — use the same verified descriptor for headers and body and release it unless transfer succeeds.
- E `packages/learn/src/host/reading/storage/course-file-access.ts:63` — defer bytes behind same-opening placement while independently re-reading required use for visibility.

#### 04-O — Reading program and step snapshots

- E `packages/learn/src/host/reading/service/program.ts:55` — reading steps count for lesson progress but not scoring.
- E `packages/learn/src/host/reading/service/program.ts:115` — unprepared modules count toward the plan maximum, and only the final weighted progress is rounded.
- E `packages/learn/src/host/reading/service/step.ts:116` — older presentation of even the current content version lacks current next-step navigation; retain sequential projection.
- E `packages/learn/src/host/reading/storage/authored-step-content.ts:31` — allocate from occupied slots and retain copied text evidence for post-write verification before publication.
- E `packages/learn/src/host/reading/storage/program-snapshot.ts:28` — an outline needs confirmed metadata but must not load separate step bodies or use the body-access diagnostic gate.
- E `packages/learn/src/host/reading/storage/step-snapshot.ts:64` — unfinished preparation can explain absence, but cannot supply published step or source proof.
- E `packages/learn/src/host/reading/storage/step-snapshot.ts:76` — follow version pointers covered by published change authority, not merely occupied history slots.
- E `packages/learn/src/host/reading/storage/step-snapshot.ts:246` — a real match can prove a source despite unrelated damaged history; absent a match that damage prevents a definite mismatch.
- E `packages/learn/src/host/reading/storage/step-snapshot.ts:289` — report damaged stored text against the step revision, not the private blob.
- E `packages/learn/src/host/reading/storage/step-snapshot.ts:345` — choose current/history before text I/O and consult preparation only when no published identity is known.

#### 04-P — Reading agent snapshot and saved place

- E `packages/learn/src/host/reading/service/read-agent-course.ts:100` — rank and slice by stored data before native lookup; unavailable chats stay in their slots. `conversationPage` (100–131) is independent of the reserved types and projection at 17–69 and 140–189.
- E `packages/learn/src/host/reading/storage/agent-course-snapshot.ts:42` — validate program authority before reporting a missing requested module; all modules still contribute plan metadata.
- E `packages/learn/src/host/reading/storage/agent-course-snapshot.ts:72` — reuse library metrics for consistent attainable points without discarding unprepared modules from the plan.
- E `packages/learn/src/host/reading/storage/agent-course-snapshot.ts:99` — a damaged owned link is not missing but cannot contribute details; other titles must pass the visibility check.
- H `packages/learn/src/host/reading/storage/agent-course-snapshot.ts:178` — `capture`, 178–217, intersects DSL-14's 205–241 snapshot wiring for draft-onboarding data.
- E `packages/learn/src/host/reading/storage/last-place-write.ts:42` — abort does not revoke acknowledgement and diagnostics do not decide whether a cancelled, unknown or refused write took effect.

#### 04-Q — Reading deletion receipts and remnants

- E `packages/learn/src/host/reading/storage/bind-course-leftovers.ts:21` — initial eligibility is not cleanup authority; recheck candidate proof under the per-course queue.
- E `packages/learn/src/host/reading/storage/course-cleanup-receipt.ts:21` — use receipt ownership tied to both file identity and the proved course directory.
- E `packages/learn/src/host/reading/storage/course-cleanup-receipt.ts:31` — read via the verified descriptor and recheck the path so replacement cannot masquerade as the same receipt.
- E `packages/learn/src/host/reading/storage/course-deletion-files.ts:64` — evidence must survive an approved sibling unlink but not change during inspection.
- E `packages/learn/src/host/reading/storage/course-deletion-files.ts:100` — recheck remaining proof and absent unapproved aliases after each ordered unlink.
- E `packages/learn/src/host/reading/storage/course-deletion-files.ts:128` — retain the placement carrying authority until the other aliases are gone; that placement depends on the recorded proof.
- E `packages/learn/src/host/reading/storage/course-deletion-files.ts:176` — prove placement and match the byte evidence to recorded metadata rather than treating a new fingerprint as authorization.

### Rule-by-rule self-check

| Rule | Code or evidence | Existing check or reason no new test applies |
| --- | --- | --- |
| D1 and D2; preparation 78: keep public and cyclomatic gates independent; 24 physical lines inclusive in the existing authored scope; no placeholder fix or new visitors here. | 04 does not edit ESLint, dependencies, fixtures or the measured configuration. 06 owns enforcement and comparison. | Existing aggregate lint validates JSDoc tags; proposed-rule fixtures and whole-inventory comparison are reserved to 06. |
| D3 and criterion 1; AGENTS: explain why, keep the explanation local when necessary, and do not pad, squeeze, split or add layers. | Each E entry records the invariant or failure boundary explained; existing branch comments were retained. No executable code changed. | Comment-only diff and current lint; no application test asserts prose. |
| D3: do not add tag policy, blanket disables or exceptions without exact evidence. | New tags carry scope, proof, lifetime or result roles under the current preset. No suppression, config, proposed exception or new seam. | Existing aggregate lint and disposition review. |
| D3 and criterion 2; preparation 79; mechanisms 87–88: preserve deciding acknowledgement, scope release, refusal/unknown outcome and observer failure order. | Publication source and explaining comments at its boundary were left in place. The regression fixture now names the two controlled boundaries without changing them. | `announces $state membership only after the deciding ACK and release`; `does not announce or retry a commit with outcome %s`; `rejects a stale basis and preserves success when the observer fails`. |
| D3 and criterion 2; mechanisms 88 and 96: keep opening, cursor ordering, the replay floor, loss and cancellation distinct. | `LibraryChanges.#stream` documents the current opening/reconnect rule; no code or cursor shape changed. | `resumes at the replay floor and resets a lagging reader from its last handled cursor`; `the watch adapter maps semantic cursor issues but leaves unknown failures to Gateway`. |
| D3 and criterion 2; mechanisms 89–93: preserve validation before storage, stable query order, typed error paths and deletion/read precedence. | Library service, program snapshot, and RPC documentation only; shared validators and their import direction untouched. | `orders the library by section, then latest of creation and activity, then courseId`; `validates step and source input before admitting the current opening`; `program readiness preserves refusal, cancellation and the ready view`. |
| D3 and criterion 2; mechanisms 94–95: preserve exact source proof and shared file addressing; keep late cancellation, erasure, descriptor lifetime and typed read errors. | Reading and Materials comments leave shared source/file contracts and storage adapters untouched. | `proves a historical source without reading older content or substituting a broken candidate`; `preserves the request abort while probing and disposes without starting a body`; `only projects a saved copy when its original proof and checksum still hold`. |
| D3: preserve the first-party runner's admission, profile and durable effect boundaries. | Runner documentation distinguishes unresolved creation, observed inactivity and removal, including recovery from previously saved evidence. | `never resubmits unknown creation even if the scoped list is temporarily empty`; `restart stops the owned check and uses only its already saved bounded outcome`. |
| D4 and criteria 1 and 4: account for every original finding, including exact holds; do not change unrelated or previously excluded paths. | The disposition ledger covers the unchanged original 04-A–Q scope; source comments and one fixture comment only. 06 owns the comparable final inventory. | Compare the ledger to the baseline map and inspect the comment-only diff; no new scan of the proposed rule in 04. |
| D5: keep peer work separate. | DSL-14's overlapping callables were left untouched; no DSL-87 shape, fixture, guidance or profiling edits and no final configuration changes. | Exact H ranges above and diff review; Dot sequences final reconciliation. |
| Spec 51–52, criterion 3 and AGENTS What to test: use existing owned interfaces and do not add dependency, stand or product behavior checks. | Publication and cursor regressions are the ticket's named seams; no behavior change or uncovered regression risk requires a new case. Other owners' regressions are read/run only. | One existing aggregate gate with bounded workers; command, full output and exit status under `.local/task-runs/dsh-learn-roadmap-88/04-check.*`. No independent stand or vendor test. |
| Spec traceability 63–68: no screens or boards; preserve product behavior and browser-safe dependency direction. | No Client, shared, common storage, mount logic, product assets or imports changed. | Comment-only diff; no design or browser acceptance applies. |

Changed paths are the E paths above (including the single comment in the publication regression). No edits to either wholly held path (`update-course.ts` as qualified at 04-A, and `register-course-tools.ts`), any H callable, the publication implementation, the finding-free cursor regression, or browser-safe shared source. No source was reassigned across other tickets.

### Group 2 review corrections

| Rule | Corrected explanation | Existing evidence |
| --- | --- | --- |
| D3 and criterion 2: preserve file admission within the current opening. | `host/index.ts` (`bindPublishedReads`): issuance and download use the same access rules, not a frozen publication snapshot. Download rechecks current confirmed use in its opening. | `bindCourseFileAccess` reads required use for link projection and again for visibility; `links a structured image only with scoped evidence and does not open its bytes` exercises issuance. |
| D3 and criterion 2: keep section and continuation independent. | `host/library/model.ts` (`projectSummary`): waiting for a required diagnostic disables continuation independently of passing and full progress. | `does not use a passing score as a substitute for the diagnostic`. |
| D3 and criterion 2: preserve stable ordering after selection. | `host/library/service.ts` (`orderCourses`): default ordering groups without an explicit section, including after title or activity filtering. | `selectCourses` precedes `orderCourses`, whose grouping checks only sort and section; `orders the library by section, then latest of creation and activity, then courseId` checks the default order. |
| D3 and criterion 2: distinguish the outline from the body gate. | `host/rpc.ts` (`getProgram`): the confirmed program carries `awaitingDiagnostic`, while the gate is for step bodies. | `keeps installed course names while waiting and makes an unreadable diagnostic explicit`. |
| D3 and criterion 2: document only the observed file checks. | `host/authoring/tools/read-course-icon.ts` (`scopedRead`): compare workspace identity, target key and file version before and after reading, without claiming continuous observation. | `checks target identity as well as native versions`; `refuses bytes if workspace scope changes before confirmation`. |

Only those five JSDoc blocks and the review record changed. The original diagnostic classifications and behaviour remain intact; no tests were added and no baseline was rescanned.

### 2026-12-28 UTC — Final review correction self-check

| Rule | Corrected explanation | Existing evidence |
| --- | --- | --- |
| D3 and criteria 1–3: describe the actual runner admission and failure boundary without changing it. | `ContainerRunner.run` holds the slot for a known container until confirmed inactivity, even if removal fails. A rejected create can clear that slot without inactivity proof; `dockerCheckCreate` separately prevents a competing create while dispatch is uncertain. | `preserves the failed check outcome and admits no other check after failed termination`; `admits a fresh check when the exact container stopped but removal failed`; `never resubmits unknown creation even if the scoped list is temporarily empty`. |

Only `container-run.ts` JSDoc changed under 04. No new application test or inventory run; scoped check receipts are in `.local/task-runs/dsh-learn-roadmap-88/06-review-fix-*`. Final aggregate and package gates remain with Dot.
