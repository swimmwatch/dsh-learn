# Task 60: Publication and recovery implementation groups

[Roadmap Task](../dsh-learn-roadmap/issues/60-write-and-recover.md#preparation) · [Approved specification](spec.md#implementation-decisions) at `760c6950f34eb1cb449ead75286b61e8fc6a8569` · merged Task 54 baseline `062eaabd0694d6f103e7a891ae6a64bc7aec12b6`.

## Execution order

Run only the next group after Dot reads and approves this plan. A group's tickets are independent at its start and have disjoint expected edits. Integrate and verify the whole group before moving on. Do not initialize a new backend, introduce an unused port, change public transport, or start a stand during implementation.

| Group | Tickets in parallel | Result at the end of the group |
| --- | --- | --- |
| 1 | [01](issues/01-stage-owned-files.md), [02](issues/02-clear-interrupted-change.md) | Owned streamed file; verified numbered recovery for readable interrupted changes. |
| 2 | [03](issues/03-read-remove-owned-files.md) and proposed prerequisite [17](issues/17-stabilize-generation-fixtures.md), then remaining [04](issues/04-preserve-damaged-change.md) | 03 continues independently. Dot must approve the split before integrating 17 or starting the remaining 04. One group integration/review; no group 3 until group 2 is complete and verified. |
| 3 | [05](issues/05-round-trip-stored-text.md), [06](issues/06-order-startup-recovery.md) | Inline/file text round-trip; numbered recovery before readiness. |
| 4 | [07](issues/07-queue-and-publish-course-change.md), [08](issues/08-protect-referenced-files.md) | Real queued metadata change; all-table reference fence exercised at a removal boundary. |
| 5 | [09](issues/09-publish-course-content.md) | Complete content publication through the composed internal service. |
| 6 | [10](issues/10-clean-startup-leftovers.md), [11](issues/11-verify-native-outcomes.md) | Startup captures and rechecks owned leftovers; native rejection and uncertainty tested. |
| 7 | [12](issues/12-prove-downgrade-preservation.md), [13](issues/13-prove-crash-recovery.md), [14](issues/14-seed-disposable-course.md) | Distinct downgrade and crash evidence; sample startup wired in the disposable fixture. |
| 8 | [15](issues/15-change-disposable-course.md), [16](issues/16-exclude-sample-from-package.md) | Fixture command and README; production archive exclusion checked offline. |

## Boundaries and budgets

- The approved plan has 16 actionable tickets. Estimate code/test changes independently of the separate tracker-only status commit. All tickets use bounded source ranges (40 KB hard ceiling), at most 10 full code reads, at most 300 changed lines in six code/test files, and at most 69 physical lines per production file. Split before work if an estimate does not fit; don't weaken tests or pack production files to fit. Apply the existing import and coverage gates.
- Expected-path abbreviations: `H` = `packages/learn/src/host`; `I` = `tests/integration`; `F` = `tests/fixtures`; `S` = `scripts/stand`; `O` = `tests/stand`. Earlier estimates listed the tracker record conservatively; the separate status commit does not count towards the implementation write set. New filenames are proposed responsibility locations, not existing APIs. No schema or generation change without an actual changed placement, record kind or preservation reason. Ticket 01 introduces the file placement; later changes to the generation append, never rewrite, history. When a previously published inventory record changes, update the existing gate in the same slice.
- Use one real consumer when introducing each port. Use Task 54's validated profile gate, guarded intents, narrow constructor-injected repositories and native acknowledgement; feature storage owns row rules, common Host storage coordinates, Host composition injects. Confirm with typed fakes for service decisions, temporary native stores for persistence, real child processes for restart and the existing archive/stand checks. No extra production endpoint, test transport, framework or worker. No Task 60 screens, states, snapshots or components; see [spec trace](spec.md#prd-and-design-trace), lines 65–85.

## Group 2 split awaiting approval

- 04 was originally forecast to need eight code/test files once the supported preservation kind changed: the six paths in its revised scope plus the two live compatibility fixtures. Only the two-file fixture change is actually measured and committed locally (`3de5c58aee9fceebbd2f925075cb9efb149803bd`); there is no production diff for the remaining six. Do not merge this candidate or enable damaged-row deletion from this planning commit. 03 continues from `4084cf5f8ba3816dc64d8446a35d3cded7da33a8` without needing this prerequisite.
- [17](issues/17-stabilize-generation-fixtures.md) is proposed as an independent test ticket, not completion of 04. The first executor reported 72,845 bytes of document excerpts against the 40 KB ceiling and 10 full code reads. Preserve its passing commit and evidence; the smaller explicit input ranges in 17/04 are the review and continuation budget, not retroactive approval of the overage.
- Count remains **2 resolved out of 16** under the current approved plan. If Dot approves 17 as actionable, the denominator becomes **17**. The preserved candidate may count once only after the scoped verification and adoption of that ticket; it must not also count as completed 04. Group 2 gets one integration review after its approved work is integrated, not a separate review cycle for the candidate. Group 3 remains gated by completion and verification of group 2.

## Acceptance trace

| Spec | Implementation and home of the distinct proof |
| --- | --- |
| D1/D3/D4, T1 | 07 owns queue, stale/no basis, independent courses, cancellation/disposal and confirmed announcement under typed ports; 09 adds complete content; 11 proves actual native error and late acknowledgement semantics. |
| D2, T3 | 01 owns staging and broken/full-write cases; 03 owns file reads, range integrity and confinement; 05 owns exact Unicode placement, guarded file metadata and reopen. |
| D5/D6, T4 | 02/04 own numbered cleanup and preservation; proposed 17 only stabilizes the existing live-generation fixtures; 06 owns startup ordering and the readiness barrier; 08/10 own references, known-generation removal and race; 12 owns the two-build downgrade and pre-confirmation refusal. |
| T2 | 11 owns native error propagation; 13 owns the real kill/reopen matrix and non-duplication, not another fault-injection suite. |
| D7, T5 | 14/15 implement the stand-only sample and command with offline regressions; 16 checks the actual product archive offline. Live packed product evidence is deferred below. |

[Adaptation 21](../dsh-learn-roadmap-54/issues/21-track-ordered-recovery.md#verifiable-result), lines 13–19: actual publication 07/09, recovery 02/04/06/08/10; verification 11–13 and step 6. [Adaptation 22](../dsh-learn-roadmap-54/issues/22-track-worker-operation-context.md#verifiable-result), lines 13–19: actual write scope 07/09, restart lifetime 06/10, evidence 11/13. Task 17 keeps module preparation and its lifecycle. The [merged register](../dsh-learn-roadmap-54/map.md#adaptation-register), lines 65–71, does not transfer Task 05's stream or Task 13's deletion/agent operations. No placeholder implementations of startup steps owned by later Tasks.

## Deferred product evidence — not an implementation ticket

After all implementation groups and final review, run step 6 on Task 60's **Linux disposable stand** only, with the exact packed/installed build and no model. Verify the fixture creates the correct sample on startup, the full contents survive reopen, the stand command changes it while the panel stays open, and an owned DSH process stop during a change leaves a consistent view on reopen. Confirm the archive exclusion and launch/build identities without logging credentials or private launch information. No new UI to display course contents: later Tasks own it; the fixture's internal readback is the oracle. Keep offline Linux/macOS/Windows CI evidence separate; process termination is not power failure. Use [workflow product check](../../WORKFLOW.md#product-check), lines 123–135, and [stand evidence rules](../../docs/TEST-STAND.md#evidence-and-results), lines 72–78. Nothing in this plan authorizes live checks during steps 4–5.
