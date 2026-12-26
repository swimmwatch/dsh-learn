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
| 5 | [09](issues/09-publish-course-content.md) | Complete content publication through the composed internal service; pending Dot's verification and approval. |
| 6 | [10](issues/10-clean-startup-leftovers.md), [11](issues/11-verify-native-outcomes.md) | Startup captures and rechecks owned leftovers; native rejection and uncertainty tested. |
| 7 | [12](issues/12-prove-downgrade-preservation.md), [13](issues/13-prove-crash-recovery.md), [14](issues/14-seed-disposable-course.md) | Distinct downgrade and crash evidence; sample startup wired in the disposable fixture. |
| 8 | [15](issues/15-change-disposable-course.md), [16](issues/16-exclude-sample-from-package.md) | Fixture command and README; production archive exclusion checked offline. |

## Boundaries and budgets

- The plan has 18 tickets after the Group 4 split, 10 resolved. Estimate code/test changes independently of the separate tracker-only status commit. All tickets use bounded source ranges (40 KB hard ceiling), at most 10 full code reads, at most 300 changed lines in six code/test files, and at most 69 physical lines per production file. Split before work if an estimate does not fit; don't weaken tests or pack production files to fit. Apply the existing import and coverage gates.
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

- 2026-12-26 (UTC) — [07](issues/07-queue-and-publish-course-change.md), [08](issues/08-protect-referenced-files.md) and [18](issues/18-adapt-native-course-publication.md) are resolved: **10 of 18**. Group 5 remains pending Dot's verification and approval. The initial published merge `f11537e8349c4a657df4b9c3c5e06ecf1ed8b65a` passed 560 node/client + 31 offline tests and 613/613 branches. The final integration retains the original commits and all seven corrections in order.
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

## Acceptance trace

| Spec | Implementation and home of the distinct proof |
| --- | --- |
| D1/D3/D4, T1 | 07 owns queue, stale/no basis, independent courses, cancellation/disposal and confirmed announcement under typed ports; 18 proves native metadata publication, refusal and reopen; 09 adds complete content; 11 proves actual native error and late acknowledgement semantics. |
| D2, T3 | 01 owns staging and broken/full-write cases; 03 owns file reads, range integrity and confinement; 05 owns exact Unicode placement, guarded file metadata and reopen. |
| D5/D6, T4 | 02/04 own numbered cleanup and preservation; 17 only stabilizes the existing live-generation fixtures; 06 owns startup ordering and the readiness barrier; 08/10 own references, known-generation removal and race; 12 owns the two-build downgrade and pre-confirmation refusal. |
| T2 | 11 owns native error propagation; 13 owns the real kill/reopen matrix and non-duplication, not another fault-injection suite. |
| D7, T5 | 14/15 implement the stand-only sample and command with offline regressions; 16 checks the actual product archive offline. Live packed product evidence is deferred below. |

[Adaptation 21](../dsh-learn-roadmap-54/issues/21-track-ordered-recovery.md#verifiable-result), lines 13–19: actual publication 07/09, recovery 02/04/06/08/10; verification 11–13 and step 6. [Adaptation 22](../dsh-learn-roadmap-54/issues/22-track-worker-operation-context.md#verifiable-result), lines 13–19: actual write scope 07/09, restart lifetime 06/10, evidence 11/13. Task 17 keeps module preparation and its lifecycle. The [merged register](../dsh-learn-roadmap-54/map.md#adaptation-register), lines 65–71, does not transfer Task 05's stream or Task 13's deletion/agent operations. No placeholder implementations of startup steps owned by later Tasks.

## Deferred product evidence — not an implementation ticket

After all implementation groups and final review, run step 6 on Task 60's **Linux disposable stand** only, with the exact packed/installed build and no model. Verify the fixture creates the correct sample on startup, the full contents survive reopen, the stand command changes it while the panel stays open, and an owned DSH process stop during a change leaves a consistent view on reopen. Confirm the archive exclusion and launch/build identities without logging credentials or private launch information. No new UI to display course contents: later Tasks own it; the fixture's internal readback is the oracle. Keep offline Linux/macOS/Windows CI evidence separate; process termination is not power failure. Use [workflow product check](../../WORKFLOW.md#product-check), lines 123–135, and [stand evidence rules](../../docs/TEST-STAND.md#evidence-and-results), lines 72–78. Nothing in this plan authorizes live checks during steps 4–5.
