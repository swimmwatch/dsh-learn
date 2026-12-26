# Task 60: Publication and recovery implementation groups

[Roadmap Task](../dsh-learn-roadmap/issues/60-write-and-recover.md#preparation) · [Approved specification](spec.md#implementation-decisions) at `760c6950f34eb1cb449ead75286b61e8fc6a8569` · merged Task 54 baseline `062eaabd0694d6f103e7a891ae6a64bc7aec12b6`.

## Execution order

Run only the next group after Dot reads and approves this plan. A group's tickets are independent at its start and have disjoint expected edits. Integrate and verify the whole group before moving on. Do not initialize a new backend, introduce an unused port, change public transport, or start a stand during implementation.

| Group | Tickets in parallel | Result at the end of the group |
| --- | --- | --- |
| 1 | [01](issues/01-stage-owned-files.md), [02](issues/02-clear-interrupted-change.md) | Owned streamed file; verified numbered recovery for readable interrupted changes. |
| 2 | [03](issues/03-read-remove-owned-files.md) independently of prerequisite [17](issues/17-stabilize-generation-fixtures.md), then remaining [04](issues/04-preserve-damaged-change.md) | Dot approved the split; all three tickets are resolved after a single group integration and review. |
| 3 | [05](issues/05-round-trip-stored-text.md), [06](issues/06-order-startup-recovery.md) | Resolved: inline/file text round-trip; numbered recovery before readiness. See the [Group 3 outcome](#group-3-outcome). |
| 4 | [07](issues/07-queue-and-publish-course-change.md) with its native completion [18](issues/18-adapt-native-course-publication.md); independent [08](issues/08-protect-referenced-files.md) | 07's passing queue/service slice is preserved locally; 18 needs Dot's direct read before work starts. Integrate and review the whole group once. |
| 5 | [09](issues/09-publish-course-content.md) | Complete content publication through the composed internal service. |
| 6 | [10](issues/10-clean-startup-leftovers.md), [11](issues/11-verify-native-outcomes.md) | Startup captures and rechecks owned leftovers; native rejection and uncertainty tested. |
| 7 | [12](issues/12-prove-downgrade-preservation.md), [13](issues/13-prove-crash-recovery.md), [14](issues/14-seed-disposable-course.md) | Distinct downgrade and crash evidence; sample startup wired in the disposable fixture. |
| 8 | [15](issues/15-change-disposable-course.md), [16](issues/16-exclude-sample-from-package.md) | Fixture command and README; production archive exclusion checked offline. |

## Boundaries and budgets

- The plan has 18 tickets after the Group 4 split, 7 resolved. Estimate code/test changes independently of the separate tracker-only status commit. All tickets use bounded source ranges (40 KB hard ceiling), at most 10 full code reads, at most 300 changed lines in six code/test files, and at most 69 physical lines per production file. Split before work if an estimate does not fit; don't weaken tests or pack production files to fit. Apply the existing import and coverage gates.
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

- 2026-12-26 — Dot verified Group 3 and approved Group 4. The first 07 draft measured 358 changed lines before the cancellation matrix and included production files of 81 and 86 lines. Dot retained exact local candidate `f19beba134b446b36d07e16528a65abdb939cec6` (300 lines in four files; 556 node/client + 31 offline, 555/555 branches) and approved recording the native remainder as [18](issues/18-adapt-native-course-publication.md). This is a plan-only publication, not integration. Do not start 18 until Dot directly reads the published plan; 08 continues independently.
- 07 remains open: the queue/workflow proof with typed fakes is not proof of guarded SQLite publication. Ticket 18 consumes the preserved commit, not the `resolved` status of 07. After the native remainder and 08 pass, integrate together, run one group review, then close 07/08/18 only against their actual evidence. Group 5 remains gated on Group 4 verification.
- The original 07 read was 39,348 bytes of targeted sources plus 6,676 bytes of neighboring ranges (46,024 bytes conservatively charged against 40 KB). Procedural/tool sources were 51,456 bytes separately; installed API excerpts were 2,301 bytes, and source reads were seven full plus three near-full. Keep this history without retrospective waiver. The new slice has its own narrow source ranges and must measure before reading more.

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
