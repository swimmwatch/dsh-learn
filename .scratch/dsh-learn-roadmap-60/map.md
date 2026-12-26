# Task 60: Publication and recovery implementation groups

[Roadmap Task](../dsh-learn-roadmap/issues/60-write-and-recover.md#preparation) · [Approved specification](spec.md#implementation-decisions) at `760c6950f34eb1cb449ead75286b61e8fc6a8569` · merged Task 54 baseline `062eaabd0694d6f103e7a891ae6a64bc7aec12b6`.

## Execution order

Run only the next group after Dot reads and approves this plan. A group's tickets are independent at its start and have disjoint expected edits. Integrate and verify the whole group before moving on. Do not initialize a new backend, introduce an unused port, change public transport, or start a stand during implementation.

| Group | Tickets in parallel | Result at the end of the group |
| --- | --- | --- |
| 1 | [01](issues/01-stage-owned-files.md), [02](issues/02-clear-interrupted-change.md) | Owned streamed file; verified numbered recovery for readable interrupted changes. |
| 2 | [03](issues/03-read-remove-owned-files.md) independently of prerequisite [17](issues/17-stabilize-generation-fixtures.md), then remaining [04](issues/04-preserve-damaged-change.md) | Dot approved the split; all three tickets are resolved after a single group integration and review. |
| 3 | [05](issues/05-round-trip-stored-text.md), [06](issues/06-order-startup-recovery.md) | Resolved: inline/file text round-trip; numbered recovery before readiness. See the [Group 3 outcome](#group-3-outcome). |
| 4 | [07](issues/07-queue-and-publish-course-change.md) with its native completion [18](issues/18-adapt-native-course-publication.md); independent [08](issues/08-protect-referenced-files.md) | Resolved: queued rename, native publication and protected file references. See the [Group 4 outcome](#group-4-outcome). |
| 5 | [09](issues/09-publish-course-content.md) → [19](issues/19-publish-authoritative-course-content.md) → [21](issues/21-acknowledge-authoritative-course.md) → [22](issues/22-commit-authored-course-authority.md) → [20](issues/20-wire-native-course-publication.md) | Resolved after Dot approved the published splits. The final chain keeps preparation, admission and the deciding ACK in one course scope and wires the internal operation. See the [Group 5 outcome](#group-5-outcome). |
| 6 | [10](issues/10-clean-startup-leftovers.md), [11](issues/11-verify-native-outcomes.md) | Pending Dot's verification and approval. Planned: capture and recheck owned startup leftovers; verify native rejection and uncertain outcomes. |
| 7 | [12](issues/12-prove-downgrade-preservation.md), [13](issues/13-prove-crash-recovery.md), [14](issues/14-seed-disposable-course.md) | Distinct downgrade and crash evidence; sample startup wired in the disposable fixture. |
| 8 | [15](issues/15-change-disposable-course.md), [16](issues/16-exclude-sample-from-package.md) | Fixture command and README; production archive exclusion checked offline. |

## Boundaries and budgets

- The plan has 22 tickets after the Group 5 split, 15 resolved. Estimate code/test changes independently of the separate tracker-only status commit. All tickets use bounded source ranges (40 KB hard ceiling), at most 10 full code reads, at most 300 changed lines in six code/test files, and at most 69 physical lines per production file. Split before work if an estimate does not fit; don't weaken tests or pack production files to fit. Apply the existing import and coverage gates.
- Expected-path abbreviations: `H` = `packages/learn/src/host`; `I` = `tests/integration`; `F` = `tests/fixtures`; `S` = `scripts/stand`; `O` = `tests/stand`. Earlier estimates listed the tracker record conservatively; the separate status commit does not count towards the implementation write set. New filenames are proposed responsibility locations, not existing APIs. No schema or generation change without an actual changed placement, record kind or preservation reason. Ticket 01 introduces the file placement; later changes to the generation append, never rewrite, history. When a previously published inventory record changes, update the existing gate in the same slice.
- Use one real consumer when introducing each port. Use Task 54's validated profile gate, guarded intents, narrow constructor-injected repositories and native acknowledgement; feature storage owns row rules, common Host storage coordinates, Host composition injects. Confirm with typed fakes for service decisions, temporary native stores for persistence, real child processes for restart and the existing archive/stand checks. No extra production endpoint, test transport, framework or worker. No Task 60 screens, states, snapshots or components; see [spec trace](spec.md#prd-and-design-trace), lines 65–85.

## Group 2 outcome

- 2026-12-26 — Dot approved splitting the original eight-path forecast for 04 into its six-path damaged-recovery slice and [17](issues/17-stabilize-generation-fixtures.md)'s two-file fixture prerequisite. 03 did not need the prerequisite. The exact fixture commit was verified and adopted once, before the remainder of 04. No split approval was outstanding. Closing Group 2 brought the total to **5 of 17** resolved. Group 3 was gated at that point, before Dot verified this outcome.
- The original 04 document-input overage (72,845 bytes against 40 KB, 10 full code reads) remains recorded. The continuation used 15,005 document bytes. The correction implementer reported a separate cumulative 69,213 document bytes across the three corrections, also over 40 KB. Neither overage is waived retrospectively.
- Initial integration at `1a51f3e5db3a5ed59c64bdb6e2bc59727d00c616` passed 538 node/client + 31 offline tests. On corrected tip `677f770f2a2ae37cd9780e7d7b17db144bea744d`, the same Standards and Spec reviewers closed all original findings, without reopening the full review; minor recovery fixture duplication was deferred. The correction run passed 95/95 focused, 539 node/client + 31 offline tests and 473/473 branches, plus package, diff and full-message lint (exit 0). Intermediate type, lint, coverage and draft-message failures were fixed before the passing runs.
- The final integrator reviewed the diff and found no blocker. At the corrected tip, the fresh `pnpm run check` passed 539 node/client + 31 offline tests with 473/473 branches; `pnpm run check:package` and `git diff --check` also passed. All exited 0; separate sanitized stdout, stderr and exit evidence is in `.local/task-runs/dsh-learn-roadmap-60/group-2-final/`. No live product check was run.

## Group 3 outcome

- 2026-12-26 — [05](issues/05-round-trip-stored-text.md) and [06](issues/06-order-startup-recovery.md) are resolved, bringing the total to **7 of 17**. Group 4 has not started and remains gated on Dot's verification of this outcome and approval to proceed. The previously resolved 03, 04 and 17 acceptance boxes now reflect their existing Group 2 evidence; no implementation or result changed for those tickets.
- First integration at `0ea0aa22ac897a98c12c0f26344c8916d56d237d` passed 551 node/client + 31 offline tests with 515/515 branches. The original Standards and Spec reviewers closed all original findings on one targeted recheck of the exact corrections, without another full review. The optional key-construction simplification was left unchanged.
- The first correction check failed on JSDoc lint. The saved `check-rerun` passed 551 node/client + 31 offline tests with 516/516 branches. Correction input was 62,844 document bytes (59,215 excluding skill text), above the 40 KB cap. Dot retained the exact tested commits; the overage was not waived retrospectively.
- The final integrator reviewed the diff and found no blocker. Substantive document input was 26,848 bytes; including the read procedural material, it was 43,718 bytes. On corrected tip `932db55b91c2f13fb76a9fde3c9d835ea8f34c8d`, the fresh `pnpm run check` passed 551 node/client + 31 offline tests with 516/516 branches; `pnpm run check:package` and `git diff --check` also passed. All exited 0; separate sanitized stdout, stderr and exit evidence is in `.local/task-runs/dsh-learn-roadmap-60/group-3-final/`. No live product check was run.

## Group 4 bounded split

- 2026-12-26 — Dot verified Group 3 and approved Group 4. The first 07 draft measured 358 changed lines before the cancellation matrix and included production files of 81 and 86 lines. Dot retained exact local candidate `f19beba134b446b36d07e16528a65abdb939cec6` (300 lines in four files; 556 node/client + 31 offline, 555/555 branches) and approved recording the native remainder as [18](issues/18-adapt-native-course-publication.md). That publication was plan-only; 18 was gated on Dot's direct read of the published plan, while 08 could continue independently.
- At the split 07 stayed open: the queue/workflow proof with typed fakes was not proof of guarded SQLite publication. Ticket 18 consumed the preserved commit, not the `resolved` status of 07. Both slices and 08 were then integrated together for one group review.
- The original 07 read was 39,348 bytes of targeted sources plus 6,676 bytes of neighboring ranges (46,024 bytes conservatively charged against 40 KB). Procedural/tool sources were 51,456 bytes separately; installed API excerpts were 2,301 bytes, and source reads were seven full plus three near-full. No retrospective waiver was given.

## Group 4 outcome

- 2026-12-26 (UTC) — [07](issues/07-queue-and-publish-course-change.md), [08](issues/08-protect-referenced-files.md) and [18](issues/18-adapt-native-course-publication.md) were resolved: **10 of 18** at that point. Dot subsequently verified and approved Group 5. The initial published merge `f11537e8349c4a657df4b9c3c5e06ecf1ed8b65a` passed 560 node/client + 31 offline tests and 613/613 branches. The final integration retains the original commits and all seven corrections in order.
- The corrections used 39,801 cumulative substantive document bytes and ten full code reads. Standards closed its code findings on `47e60087b7c066a0dc44336ff6a91ba495c48be2`; only optional naming remains. Spec's findings were addressed, with the last major finding closed on exact tip `f72ccffee1ad7b35139441c9baff18875c68164e`. No new full review was run. The correction run passed 565 node/client + 31 offline tests, 626/626 branches, and 11 focused tests on the final 08 correction.
- The final integrator found no blocker. Review input was 39,315 unique substantive document bytes, including the acceptance trace, and 38,336 bytes of procedural source separately. The review used bounded code ranges and two full reads. On the exact corrected tip, fresh `pnpm run check` passed 565 node/client + 31 offline tests, with 626/626 branches; `pnpm run check:package` and `git diff --check` also passed. All exited 0. No fresh required check failed; the RPC negative-fixture diagnostics did not fail the run. Separate sanitized stdout, stderr and exits are under `.local/task-runs/dsh-learn-roadmap-60/group-4-final/`. No live product check was run.

| Correction commit | Changed lines / code-test files | Result |
| --- | ---: | --- |
| `153da9f45407014ce90d19cc937a792e6c45eff0` | 112 / 5 | Snapshot the rename request and refuse known unavailability before entering the queue; recheck after waiting. |
| `f8eb27528d72262ec1a15ae41803d5239d6573fd` | 100 / 6 | Refuse publication while any higher change is out of force, even beyond a gap; prove refusal and recovery in SQLite. |
| `cd615326da980d0f98ba76d2b340286348968bf2` | 145 / 6 | Recheck certified provenance for the exact captured candidate before verification and before removal. |
| `36c12572b2bda2ae77d21e674a775de060ed9723` | 54 / 6 | Share canonical change keys across creation, classification and recovery. |
| `7433b9093a5c388395efcb8d215743ea6cf6c96b` | 13 / 1 | Prove malformed or mismatched metadata is refused despite valid interruption proof. |
| `47e60087b7c066a0dc44336ff6a91ba495c48be2` | 14 / 2 | Prove ambiguous plan keys preserve pending changes; reuse course-file key construction. |
| `f72ccffee1ad7b35139441c9baff18875c68164e` | 17 / 2 | Require interruption proof for recorded files; allow `temporary` only without metadata, including on the removal-time recheck. |

## Group 5 bounded split

- 2026-12-26 (UTC) — Dot retains exact local [09](issues/09-publish-course-content.md) candidate `dde41fe205c09188819392c65f77d72da0ee6993` on `d3ac6f481dc2c003b98479002c710af54c1daf7e`. Actual diff: 269 changed lines in five code/test files; max 64 physical production lines. Native focused 11/11; full `pnpm run check` 569 node/client + 31 offline, 638/638 branches, exit 0. No authored course is visible from this slice alone. The 31 remaining lines and one code/test slot would not cover even the three identified existing lifetime/wiring files, separately from the publication remainder.
- [19](issues/19-publish-authoritative-course-content.md) consumed the exact passing local 09 commit and planning history in `88ecc0ff24ed409ff3c71dbf61489f0e31720a34`. Dot retained its passing local preparation commit `f91b2d5c4313b76033608073c32595ac2a50c149`: 298 changed lines in five files, max 64 physical production lines, 4/4 focused SQLite tests and 570 node/client + 31 offline with 644/644 branches, exit 0. That slice did not publish authority. The 401-line first-publication draft (up to 71 lines in a production file) and focused red/green evidence remain local, separate from the passing commit. Both exact preparation candidates were retained for the final integration.
- The first 21 preflight estimated **316 changed lines over six paths**, with an **83-line** deciding adapter; splitting that file alone would add a seventh path. It stopped before editing code or tests. Local merge `ee3d8a7a66d801cbe49346ae868b013b28316420` preserves exact parents `f91b2d5c4313b76033608073c32595ac2a50c149` and `3f5e2a070fc4b385310bdbc0104071fddbc68f0e`. The preflight used 34,210 substantive bytes and five full code reads; no checks other than ancestry and diff ran. Preserve `21-preflight.md` and `21-reads.tsv` in the local task-run evidence, distinct from the tested candidates.
- Dot approved documenting two smaller responsibilities. [21](issues/21-acknowledge-authoritative-course.md) consumes exact passing 19 and adds admission, required-dependency/file verification and pre-dispatch cancellation (about 190 lines across six paths; no authority). [22](issues/22-commit-authored-course-authority.md) consumes passing 21 and adds change plus one native deciding ACK (about 173 lines across three paths). They are one operation under the same queue acquisition, not externally callable phases. [20](issues/20-wire-native-course-publication.md) waits for passing 22. Start none of these from this planning commit before Dot directly reviews the published split. Verify each forecast before editing against actual line and file caps; no dummy consumer, new runtime or public operation.
- 09 input measured at most 37,851 substantive bytes, 16,614 procedural bytes and 8,501 skill bytes separately, no additional API-document bytes and ten full code reads. Passing 19 preparation measured 29,550 substantive bytes and at most eight full code reads. Historical overages elsewhere are unchanged; no waiver. At plan publication, **10 of 22** were resolved. Dot subsequently approved the published splits before the remainder began.

## Group 5 outcome

- 2026-12-26 (UTC) — [09](issues/09-publish-course-content.md), [19](issues/19-publish-authoritative-course-content.md), [21](issues/21-acknowledge-authoritative-course.md), [22](issues/22-commit-authored-course-authority.md) and [20](issues/20-wire-native-course-publication.md) are resolved together: **15 of 22**. Group 6 has not started and awaits Dot's verification and approval. No live stand was used.
- Original implementation commits retained in ancestry. Changed lines are additions plus deletions from Git numstat; the recorded full gates exited 0.

| Ticket | Exact original commit | Changed lines / files | Focused | Node/client + offline | Branches |
| --- | --- | ---: | ---: | ---: | ---: |
| 09 | `dde41fe205c09188819392c65f77d72da0ee6993` | 269 / 5 | 11/11 | 569 + 31 | 638/638 |
| 19 | `f91b2d5c4313b76033608073c32595ac2a50c149` | 298 / 5 | 4/4 | 570 + 31 | 644/644 |
| 21 | `1e06c99d1b06a961f02324698f4c80ed54753111` | 295 / 6 | 15/15 | 570 + 31 | 701/701 |
| 22 | `111ccfee91b5949e292fefdef7dbbdb93dadcb1c` | 297 / 5 | 5/5 | 571 + 31 | 713/713 |
| 20 | `be2d961f181fa454feaa91cbe01e5a39c06198b6` | 285 / 6 | 1/1 | 572 + 31 | 709/709 |

| Exact correction commit, in order | Changed lines / files | Outcome |
| --- | ---: | --- |
| `ed5ee355f28bd1dd6dfaf5c8728696952e32e25c` | 158 / 6 | Validate the intended deciding authority before staging any dependent. |
| `d6773cdb853d4e2cb6b8786e08a192fc29d7bff2` | 99 / 6 | Verify the exact prepared step record, owned file reference and complete bytes, not just equal text. |
| `a1d11275a79851076bfda9051a82a062fba0da47` | 204 / 6 | Reading owns composition and step records; authoring retains plan and deciding authority. |
| `3f5403332645efcc599a752390d48beb61094059` | 92 / 2 | Emit the confirmed internal event only after course scope release; observer failure does not change confirmation. |
| `cc757aa4d73a99dabe7af7ee4d9e04f068551183` | 3 / 1 | Exercise invalid authored step identity. |
| `a4c83269c9b07e20ab1909eb5a1ef93b262efcf8` | 198 / 6 | Share early admission; a distinct regression proves same-course queuing and rereads, stale-basis refusal, and concurrent progress for a different course. |

- Historical correction intake: 37,619 substantive bytes; nine whole-file read calls covered 13 cumulative unique whole files, over the cap of ten. No retrospective waiver. The later narrow follow-up separately measured 38,736 bytes of direct ranges and saved diff before deduplication, excluding search matches; whole-file input was one saved source file plus one configuration file.
- The first correction full check failed with eight ESLint findings. The follow-up ran 574/574 node/client tests but failed the branch gate at 706/713. On the exact final code tip the original Standards and Spec reviewers checked their findings only: all four majors and the original minors closed, with optional naming left. No new whole review was commissioned.
- The integrator checked the exact fast-forward from the original 20 commit. Selected Git hunks and the release range totaled at most 39,787 bytes before deduplication, with three whole new modules shown in hunks and no whole-file source reads. Procedural and tracker ranges were separate.
- Fresh verification on `a4c83269c9b07e20ab1909eb5a1ef93b262efcf8`: `pnpm run check` passed 574 node/client + 31 offline, 713/713 branches; package archive and Git whitespace checks passed. The native publication and stored-text suite passed 17/17; the two built composition publication cases passed 2/2. All exited 0. Sanitized stdout, stderr and actual exit files are separate under `.local/task-runs/dsh-learn-roadmap-60/group-5-final/`.

## Acceptance trace

| Spec | Implementation and home of the distinct proof |
| --- | --- |
| D1/D3/D4, T1 | 07 owns queue, stale/no basis, independent courses, cancellation/disposal and confirmed announcement under typed ports; 18 proves native metadata publication, refusal and reopen; 09 and 19 prepare owned content and hidden dependencies; 21 proves admission/refusal and cancellation before metadata dispatch, 22 proves authoritative visibility and reopen in the same scope, and 20 wires the internal service; 11 proves actual native error and late acknowledgement semantics. |
| D2, T3 | 01 owns staging and broken/full-write cases; 03 owns file reads, range integrity and confinement; 05 owns exact Unicode placement, guarded file metadata and reopen. |
| D5/D6, T4 | 02/04 own numbered cleanup and preservation; 17 only stabilizes the existing live-generation fixtures; 06 owns startup ordering and the readiness barrier; 08/10 own references, known-generation removal and race; 12 owns the two-build downgrade and pre-confirmation refusal. |
| T2 | 11 owns native error propagation; 13 owns the real kill/reopen matrix and non-duplication, not another fault-injection suite. |
| D7, T5 | 14/15 implement the stand-only sample and command with offline regressions; 16 checks the actual product archive offline. Live packed product evidence is deferred below. |

[Adaptation 21](../dsh-learn-roadmap-54/issues/21-track-ordered-recovery.md#verifiable-result), lines 13–19: actual publication 07/09, recovery 02/04/06/08/10; verification 11–13 and step 6. [Adaptation 22](../dsh-learn-roadmap-54/issues/22-track-worker-operation-context.md#verifiable-result), lines 13–19: actual write scope 07/09, restart lifetime 06/10, evidence 11/13. Task 17 keeps module preparation and its lifecycle. The [merged register](../dsh-learn-roadmap-54/map.md#adaptation-register), lines 65–71, does not transfer Task 05's stream or Task 13's deletion/agent operations. No placeholder implementations of startup steps owned by later Tasks.

## Deferred product evidence — not an implementation ticket

After all implementation groups and final review, run step 6 on Task 60's **Linux disposable stand** only, with the exact packed/installed build and no model. Verify the fixture creates the correct sample on startup, the full contents survive reopen, the stand command changes it while the panel stays open, and an owned DSH process stop during a change leaves a consistent view on reopen. Confirm the archive exclusion and launch/build identities without logging credentials or private launch information. No new UI to display course contents: later Tasks own it; the fixture's internal readback is the oracle. Keep offline Linux/macOS/Windows CI evidence separate; process termination is not power failure. Use [workflow product check](../../WORKFLOW.md#product-check), lines 123–135, and [stand evidence rules](../../docs/TEST-STAND.md#evidence-and-results), lines 72–78. Nothing in this plan authorizes live checks during steps 4–5.
