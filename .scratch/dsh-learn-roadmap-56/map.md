# Task 56: Ticket plan

**Automatic specification approval:** 2026-12-25 UTC — Dot read and accepted [spec.md](spec.md) at `996f026`, including its 14 stories, seven decisions, all five Task criteria, runner portions of PRD scenarios 23 and 30, and existing test seams. No owner question. Publication of this plan does not authorize implementation; wait for Dot's approval of the tickets.

**Scope:** [Task 56](../dsh-learn-roadmap/issues/56-closed-container.md#scope) and [specification](spec.md). No owned screen group, state IDs, components or snapshots. The Task stays `claimed`. No shared permission mechanism, new isolation layer, learner execution, new public operation, installer, browser or model. Only ordinary local Docker and the shipped Exercism pins.

**Automatic ticket-plan approval:** 2026-12-25 UTC — Dot read the full plan and all 12 individual tickets at `9ea0e02f3987964912a52a7655164c219a90ed25` and approved them. This instruction authorizes implementation of group 1 only.

## Decided by Dot

- 2026-12-25 UTC — Split only the measured remainder of 01 and 02. The passing local 01A used all 285 planned lines in six files; 02A used 221 lines in three files before adding any pinned-language verdicts and the full archive table. Retain the checked commits, test seams, coverage floors and all original criteria. The Node test project discovers Host tests (`637511b`); the Host declaration build loads Node types (`1f40d24`). These narrow prerequisites do not alter the Client or the scope.
- Keep `7478a57` (01A), `b4034a5` (02A) and `1fbfd61` (03) as local implementation evidence in their existing branches. They are not integrated or reviewed by publishing this plan; no original ticket is resolved. No new owner question. Stop publication for Dot's direct read; after that, execute the ready residual slices without another owner wait.
- 2026-12-25 UTC — The first checkpoint integrated those three exact commits locally at `6544886`. Ticket 13 then passed its checks at `be3c147` with 282 changed lines in four files. Attaching its owned address to the real listener needs about 22 more changed lines before tests on the 01A baseline and shares the listener file with 14. Preserve `be3c147`; split only listener wiring and its tests into [17](issues/17-owned-listener-lifecycle.md), after 14 and integration of `be3c147`. Leave 13 unresolved. Dot reviews this revised plan before 17 starts; 14, 15 and the already approved continuation to 16 do not wait. This publication contains documentation only and does not publish the locally integrated code.

- 2026-12-25 UTC — Automatic approval: Dot directly read the revised map and tickets 13 and 17 at `17487c86f4db4cade9a6400b913fb7d9fa7dae33`. The measured 282-line slice leaves real-listener wiring and its tests outside 13's budget. Approved 17 preserves all criteria and serializes the shared listener write after 14 while keeping the report tickets independent. No new review group or owner decision.

## Groups in execution order

Run only the named group after its predecessors have been merged into the Task branch. Tickets in a group have no dependency on each other and use distinct planned write sets. Each ticket follows the published contract and contributes one independently testable behaviour to the same runner/client; do not build substitute production paths for parallel work.

| Group | Tickets | Behaviour available after this group |
| --- | --- | --- |
| 1 | [01 Authenticate local status](issues/01-local-status.md), [02 Classify archived outcomes](issues/02-runner-outcomes.md), [03 Clean up owned objects](issues/03-owned-cleanup.md), with residual tickets 13–17 below | Typed authenticated status and dispatch, offline profile outcomes for the full archive and exact-ownership cleanup. |
| 2 | [04 Report Engine and pin availability](issues/04-engine-profile-status.md), [05 Track one profile change](issues/05-change-protocol.md), with residual [18 Decode typed change replies](issues/18-decode-change-replies.md) | A profile-independent status read and typed change acceptance, observation and stop through native IPC. |
| 3 | [06 Own one restricted container](issues/06-container-lifecycle.md) | One pinned, limited container completes or is stopped and removed through the substituted Docker boundary. |
| 4 | [07 Return a bounded check result](issues/07-check-result.md), then [19 Complete check-flow coverage and reconcile internal boundaries](issues/19-check-flow-coverage.md) | A harmless case makes the full files-in, report-out, classified-outcome round trip with substituted Docker and passes the existing coverage gate. |
| 5 | [08 Check the container boundary](issues/08-boundary-proof.md), [09 Check the resource limits](issues/09-resource-proof.md) | The same check lifecycle can report the boundary and resource observations separately. |
| 6 | [10 Prepare and qualify one profile](issues/10-profile-readiness.md) | One typed install change drives first-image proof and all six controls, or stops with the failed step and reason. |
| 7 | [11 Renew an invalidated proof](issues/11-renew-proof.md), [12 Recover and remove owned profiles](issues/12-recover-and-remove.md) | Typed verification and owned removal/recovery complete the internal contract. |

### Group 1 continuation

| Order | Work | Prerequisite and status at publication |
| --- | --- | --- |
| 1a | Retain and integrate the exact passing commits 01A, 02A and 03 without rewriting them. | Integrated locally at `6544886`; no ticket is resolved. |
| 1b | [13 / 01B — Private socket and handoff](issues/13-private-runner-handoff.md), [14 / 01C — Bounded authenticated dispatch](issues/14-bounded-runner-dispatch.md), [15 / 02B — Python and TypeScript reports](issues/15-python-typescript-reports.md) | 13's tested helper/handoff slice is local at `be3c147`; its listener wiring is in 17. 14 and 15 proceed under their existing approvals. |
| 1c | [16 / 02C — Go reports and archive completion](issues/16-go-runner-reports.md) | Requires 15's common report path and two-language regression coverage; `ready-for-agent` when 15 is integrated. |
| After 14 | [17 — Connect the owned socket lifecycle](issues/17-owned-listener-lifecycle.md) | Requires the merged 14 listener and the integrated `be3c147` slice, not closure of 13. Once Dot approves these docs, 17 can run independently of 15/16. |

During integration, 01 and 02 stayed `claimed` as original acceptance trackers: 01 required 01A + 13 + 14 + 17, and 02 required 02A + 15 + 16. Ticket 13 required 17 to connect and verify its helper; ticket 03 required the same Group 1 review as the other slices. Groups 2–7 keep their existing blockers and order. The continuation steps are checkpoints within one review group, not separate review loops. After all of group 1 is integrated, use the fixed point `922e6772e67bb603c5c44aac4f4fd99b3caf00fc` for one complete implementation review (including the supporting test/build changes); use the same reviewers only for targeted corrections. Do not review the plan as if it were implementation.

### Group 1 verification and review

- 2026-12-25 UTC — Resolved 01–03 and 13–17 after merging all slices and reviewed corrections. The Task itself remains `claimed`. Group 2 has not started.
- Full review compared `922e6772e67bb603c5c44aac4f4fd99b3caf00fc` to `54644ada1598018f6ef0e17f9df3e12c041cc197`. Standards found one major and five minor issues; Spec found two major and two minor issues, including overlapping transport and ownership findings. No critical findings. Both original reviewers checked only their findings and changed lines at `818fab9d68b0e2cf12a95d6244d586f0daac3104`. No open critical or major findings; all Spec findings closed. One non-blocking Standards judgement call remains: the Go and Python/TypeScript tests retain separate archive loaders so this correction does not change independent fixture evidence for an unrelated refactor.
- Final `pnpm run check` on merged code `521a935fd560440366bf9df3f65ac576e04346a9`: exit 0; 396 Node/Client tests and 31 offline stand-helper tests; branches 100%, type coverage 99.84% / 100%. All 79 archived cases ran as data (33 Go, 21 Python, 25 TypeScript). Full stdout and stderr are kept in `.local/task-runs/dsh-learn-roadmap-56/43-group1-final.stdout.log` and `43-group1-final.stderr.log`. No Docker, learner execution, live stand, Windows IPC or release acceptance.

### Group 2 continuation

- 2026-12-25 UTC — Decided by Dot: retain the tested 05 base `71028e0662c69faf59b618f28ea2387b94fa371e`. Its 296 changed lines in six files leave four lines below the hard maximum; a strict reply decoder and malformed-response regression cannot fit. The 285-line forecast was adjusted to the measured checked scope rather than removing assertions. The six-file full-read forecast can be adjusted for a necessary adjacent interface without exceeding ten full code files; the completed 05 slice used three. Keep all original acceptance criteria, bounded implemented inputs, existing test floors and the same authenticated listener. No product scope changes.
- 04 is integrated locally at `f9212cf2` retaining `079b2fe`. That merge passed 398 main tests and 31 offline stand-helper tests with 333/333 branches. 05's tested base remains local and unmerged; the reported check passed with 399 main tests and 31 offline stand-helper tests with 320/320 branches. Neither ticket is resolved by publishing this plan.
- After Dot reads and approves this document-only revision, integrate the exact tested 05 base without rewriting it, then implement [18](issues/18-decode-change-replies.md). 18 requires that slice, not closure of 05; 05 stays `claimed` until 18 proves correct typed success and failure over bounded native IPC. No owner wait after approval. Keep the single Group 2 review from `f6a785f23903902759f153b2f1ac9d6a3f8fc616`, with the same reviewers checking only their findings and changed lines once. Do not start Group 3.

- 2026-12-25 UTC — Automatic approval: Dot directly read the revised map and tickets 05 and 18 at `c5a77c93d1cced699ad3ed79b3ab858122123ccf`. The checked base used 296 changed lines in six files, within the hard cap despite the lower forecast. Approved 18 covers only the strict typed reply decoder and malformed-reply regression; retain the bounded reader and all original criteria.

### Group 2 verification and review

- 2026-12-25 UTC — Resolved 04, 05 and 18. The Task remains `claimed`; Group 3 has not started.
- Full review compared `f6a785f23903902759f153b2f1ac9d6a3f8fc616` to `a1de1eee30cbc0a09295404baeb839bea2f50d58`. Standards found five minor issues; Spec found two major and three minor issues. No critical findings. Both original reviewers checked only their findings and changed lines at `af516e37afe5dc9bea4226868c86bdb882ccc5ee`. All Spec findings and four Standards findings were closed by the correction; the last Standards note is recorded in [18](issues/18-decode-change-replies.md#comments). No open critical or major findings.
- Final `pnpm run check` on merged code `2ad541f78251212fa11abbadb7f2d66b1f8f970a`: exit 0; 435 Node/Client tests and 31 offline stand-helper tests; branches 100%, type coverage 99.86% / 100%. Complete stdout and stderr are in `.local/task-runs/dsh-learn-roadmap-56/58-group2-final.stdout.log` and `58-group2-final.stderr.log`. No real Docker, live stand, learner code or Windows IPC run.

### Group 3 verification and review

- 2026-12-25 UTC — Resolved 06. The Task remains `claimed`; Group 4 has not started.
- Full review compared `fe997beb4f9b91ba2da97f245eaacca586ab8568` to `4d9a1df2a6a1bb9dc9b7419b587d80bfbfdfe151`. Standards found two minor issues; Spec found one major and three minor issues. No critical findings. Both original reviewers checked only their findings and changed lines at `b64513c32296bb8c45a0c1932e35128ae313485a`; all findings closed. The corrections verify exact termination before allowing another check, timing from confirmed start, a narrow owned-container interface and immutable profile settings.
- Final `pnpm run check` on merged code `2d21c03497482bcb87b4c1391c788cc40b2dc894`: exit 0; 445 Node/Client tests, including ten lifecycle tests with the substituted driver, and 31 offline stand-helper tests. Branches 496/496; type coverage 99.86% / 100%. Complete stdout and stderr are in `.local/task-runs/dsh-learn-roadmap-56/67-group3-final.stdout.log` and `67-group3-final.stderr.log`. No real Docker, live stand, learner code or physical isolation proof.

### Group 4 continuation

- 2026-12-25 UTC — Decided by Dot: retain the exact local 07 candidate `b3a53de3b2bf6f2f3eaabfaa8d9dac11de457a08` and its tests without rewriting or retrying the original patch. It adds 299 lines across five files. All 457 main tests passed, including 12 focused tests, but `pnpm run check` exited 1 at 546/563 branches; the offline stand-helper stage did not run. Split only the 17 uncovered branches into test-only [19](issues/19-check-flow-coverage.md). No waiver, product change or merge of the incomplete candidate.
- After Dot directly reads and approves this document-only revision, add 19 on top of the exact 07 candidate locally. Merge only the combined, fully checked result into the Task branch, preserving the candidate commit. Run a single Group 4 review from the Task tip immediately before the first merge, and have the same reviewers check only their findings and changed lines once. Keep 07 `claimed` until 19 and every original criterion are verified. Group 5 does not start here.

- 2026-12-25 UTC — Automatic approval: Dot directly read the map and tickets 07 and 19 at `57632facdd0cc0e1f4ce8bcb2b93feea3588bcd3`. Approved only the 17 measured gaps in the existing test file, with production and coverage settings unchanged. A genuine defect blocks this test-only slice; do not lower or bypass an assertion.
- 2026-12-25 UTC — Decided by Dot: retain the exact test-only candidate `51ab4f7cd7c9a653c98ea09936f2b8a828158906` over `b3a53de`. It covered 14 of 17 gaps. All 466 main tests passed; the combined check exited 1 at 560/563 branches. The skipped offline helper stage passed separately (31/31, exit 0); this is not a green combined check. Independent read-only exploration confirmed the complete three-branch remainder and its call sites. Do not retry the test-only approach or add invalid substitutes. [19's measured remainder](issues/19-check-flow-coverage.md#measured-remainder) proposes limited internal changes that preserve the supported behavior and fallbacks. Publish only this plan for Dot's direct approval. Keep both candidates unmerged and 07/19 open; no new review group or Group 5 work.

### Group 4 verification and review

- 2026-12-25 UTC — Resolved 07 and 19. Dot directly read and approved the three-branch remainder at `d65cc46d267cdba121208acc18dcb5f2f5b2bfdd`. The exact candidates `b3a53de` and `51ab4f7` remain in the merged history. The Task is still `claimed`; Group 5 has not started.
- Full review compared `d65cc46d267cdba121208acc18dcb5f2f5b2bfdd` to `27a1eba39eb449e9afb750c7fb1846874a8252b1`. Standards found four minor issues; Spec found two major and one minor. No critical findings. Both reviewers checked only their findings and changed lines at `0761c58`; no major or critical remained. The required safe `detail` in the failed-create result was added with its focused regression in `732eca3`; no new review loop.
- Final `pnpm run check` on `8f0448e2d829b472e168c70efbfb73a4d1ebd02c`: exit 0; 471 Node/Client tests, including 26 check-flow tests, and 31 offline helper tests; 561/561 branches; type coverage 99.86% / 100%. The first attempt stopped before any test on a dependency-store setting mismatch. The successful retry matched the existing store and did not install dependencies; see `.local/task-runs/dsh-learn-roadmap-56/79-group4-final-compatible-store.log`. An earlier merge check had recreated dependencies and reported 444 downloads; absence of network access during that preparation is not established (`75-merge-group4-check.log`, lines 1–57). No Docker, live stand or learner execution.

## Coverage and evidence

| Task criterion | Tickets and accepted seam | Evidence at the later product check |
| --- | --- | --- |
| 1 — Profile readiness | 04, 05, 18, 10; native IPC with substituted Docker tests per-profile results and independence. | Six controls for Python, six for Go, six for TypeScript; 18 expected outcomes total. |
| 2 — First-language proof | 06–10; same restricted lifecycle, boundary and resource observations, first failure stops the sequence. | Start with each language first; all 13 restrictions before controls, one controlled unmet restriction stops the flow, shared-memory and message-queue operations refused in all three images. |
| 3 — Report and limit classification | 02A, 15, 16, 07, 10; table-driven archived fixtures plus the bounded runner path. | Control outcomes include timeout and OOM; the cached Go check with files older than two seconds succeeds. |
| 4 — Availability and access | 01A, 13, 14, 17, 04–06, 10–11; native IPC with fake credentials and substituted Docker. | Evidence for the actual OS, architecture and Docker version only; no real learner code, network listener or DSH-facing operation. |
| 5 — Lifecycle and ownership | 03, 05–07, 10, 12; substituted Docker and profile-change persistence. | Interrupt a download and reuse finished layers; verify `remove-all` beside a foreign container and image. Confirm exact ownership and no residual check resources. |

PRD 23 maps to tickets 01, 04, 06–11 (optional local runner and readiness). PRD 30 maps to tickets 01–12 (runner portion only). Preserve the distinct roles of Tasks 31, 32, 33, 35, 37, 51 and 57. Evidence does not extend to an untested OS/CPU pair or to the learner-release gate.

The Task estimate of about five tickets is not a size exemption: keep native transport, check lifetime, bounded transfer, boundary/resource observations and profile changes independently verifiable rather than merging their production files and tests into oversized slices. The numbers in each ticket are planning ceilings for the implementation diff, including tests and deletions. The coordinator records ticket status separately. Read only the cited excerpts, the common [architecture rules](../../docs/ARCHITECTURE.md#folder-map-and-imports) (lines 7–29, 58–62) and relevant code (no more than ten code files in full); include newly needed inputs in the same budget. If an estimate no longer fits, split before proceeding under [task-size.md](../../docs/agents/task-size.md#size). During implementation use offline Vitest, native IPC and substituted Docker; do not start a stand or Docker. The physical checks above belong to product check only.
