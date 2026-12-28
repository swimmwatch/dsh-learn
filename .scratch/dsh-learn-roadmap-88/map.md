# DSL-88: Implementation map

**Specification:** [spec.md](spec.md), `e239cb2065b77ae4afdd3d86e8943cdc4bb55a67`. **Task:** [DSL-88](../dsh-learn-roadmap/issues/88-explain-complex-code.md). Roadmap blockers **64 and 71** are resolved; DSL-87 is related, not blocking.

## Groups and blockers

**Total: 6 tickets, 3 groups, 5 resolved (01–05).** 06 has an independent preparation record only; the rule remains inactive. Before activation, reconcile the [remaining holds and exact exception proposals](issues/06-enforce-and-verify-documentation.md#comments).

| Group | Ticket | Direct blockers | Deliverable |
| --- | --- | --- | --- |
| 1 | [01: Baseline the documentation policy](issues/01-baseline-documentation-policy.md) | None | A reproducible whole-scope baseline and exact, disjoint assignments without activating an unfinished gate. |
| 2 | [02: Explain Client control flow](issues/02-explain-client-control-flow.md) | 01 | Client findings resolved with the same stream and navigation behaviour. |
| 2 | [03: Explain the private storage lifecycle](issues/03-explain-storage-lifecycle.md) | 01 | Common storage findings resolved with the same lock, readiness and recovery behaviour. |
| 2 | [04: Explain Host feature and shared control flow](issues/04-explain-feature-control-flow.md) | 01 | Remaining Host/shared findings resolved without changing confirmed outcomes or contracts. |
| 2 | [05: Explain maintained tooling and test helpers](issues/05-explain-maintained-tooling.md) | 01 | Findings in owned tooling and fixtures resolved without changing gate semantics, test value or coverage. |
| 3 | [06: Enable and verify the documentation gate](issues/06-enforce-and-verify-documentation.md) | 02, 03, 04, 05 (01 transitively) | The normal lint command enforces the rule with first-party regressions, permanent guidance and comparable final evidence. |

## Integration and size boundaries

- 01 tests a reversible candidate in its own worktree with the existing ESLint runner; it publishes evidence and the exact options, not an enabled candidate or a second lint pipeline. Remove the local candidate before integration. Groups 1–2 retain the ordinary green gate; 06 alone activates the rule and lands the committed rule fixtures and guidance. Candidate and final diagnostic identities, options and path scopes must match.
- 02 owns Client source; 03 owns Host common storage; 04 owns the remaining Host source and browser-safe shared source; 05 owns remaining maintained JS/TS in tooling, protocol-build source, tests and fixtures. The adjacent interface regression paths named by 02–04 belong to those tickets for this Task, not to 05. The ESLint configuration and its existing regression fixture belong to 06, which also handles any findings there. These reservations are not exclusions from the inventory.
- The paths listed in group 2 tickets are bounded starting candidates, not claimed findings. 01 records the actual finding and edit paths by ticket before group 2 starts. For each ticket, start with the listed inputs and stay near six changed files and 300 lines, including any regression; if the classified work is clearly larger or contains another behaviour, give Dot a narrower responsibility split and exact file list before edits. A slice without a finding records that result without manufacturing a change. Do not silently drop remaining findings or change a threshold to fit the plan.
- Use the existing lint fixture or the nearest named first-party interface test only where it proves owned behaviour. Do not add a regression just for comments; run the workflow's required gates at its prescribed boundaries. A product behaviour change or a new seam must return to Dot before work on it.
- Coordinate shared ESLint/fixture/guidance with DSL-87 before shared edits; use separate hunks. Preserve DSL-87's storage-generation/test-value checks and evidence; if a finding lands in an overlapping file, agree ownership of the exact hunk without excluding it. Dot serializes the merges and checks fresh main, preserving both sides.

## Baseline assignments for Dot

[Ticket 01 evidence](issues/01-baseline-documentation-policy.md#baseline-evidence) records the scan at `8ffb68620c044c3c70f2955d2c151c0a6a710441`. The exact path/diagnostic rows also live in local `01-diagnostics.tsv`; `01-paths.tsv` includes all 438 evaluated paths. These batches assign **review of a finding**, not a promised edit, rewrite or exception. Review only the reported callable and its relevant contract and retain any useful existing explanations. For the rows below, `@` lists all ESLint start lines for `jsdoc-length/require-jsdoc` (`error`, `missingJsDoc`); each diagnostic ends at column 1 of the following line. The precise start columns and other diagnostic fields are in the TSV. Prepend the row's path prefix to each path.

| Owner | Findings / paths | Size decision |
| --- | ---: | --- |
| 02 | 40 / 16 | Above six paths even without the outcome note. Partition into 02-A–E. |
| 03 | 2 / 1 | Fits; focus on the one descriptor/stream lifetime. Previously named lock, private store and startup recovery source have no report; leave unchanged. |
| 04 | 98 / 62 | Above the plan; partition by feature mechanism into 04-A–Q. Existing publication source has no report; its owned regression has one. |
| 05 | 123 / 57 | Above the plan; partition by tooling or test responsibility. Hold any overlapping DSL-87 hunk before edits. |
| 06 | 1 / 1 | Fits original plan; one callable in the config, no length finding in its fixture. Preserve both reservations. |

Batches below are a proposed ownership split **before repairs**, not additional tickets or a status change. Dot should approve or refine the boundaries before opening oversized slices. Each batch starts with at most five finding files, leaving room for its outcome notes; for long files, open only the reported hunks and directly relevant interface evidence. Keep changes near 300 lines per batch; if a real simplification and its regression cannot fit, use the existing responsibility boundary or return a narrower proposal to Dot. Do not divide a single file across implementers or use line-count-driven code splits. Where an existing test lives in another batch, it is read/run only unless Dot reassigns it; enforce this even when two batches relate to the same interface.

| Batch / responsibility | Path prefix | Exact finding paths and report start lines |
| --- | --- | --- |
| 02-A Stream cursor and retry | — | `packages/learn/src/client/watch-changes.ts` @97,152,179,205; `tests/client/library/watch-changes.test.tsx` @13 |
| 02-B Window navigation and invalidation | — | `packages/learn/src/client/library/window.ts` @338,545,777,838,940,970,997,1082; `tests/client/library/window.test.tsx` @29,60 |
| 02-C Library views and panel composition | `packages/learn/src/client/` | `library/about-page.tsx` @24; `library/course-items.tsx` @44,95,120; `library/list-state.tsx` @31,72; `library/views.tsx` @59; `panel.tsx` @191,277 |
| 02-D Reading layout and outline | `packages/learn/src/client/reading/` | `lesson-frame.tsx` @70; `outline.tsx` @26,51; `program-page.tsx` @34,66,128 |
| 02-E Reading material, source and retrieval | `packages/learn/src/client/reading/` | `step-image.tsx` @11; `step-material.tsx` @40,81,111,155; `step-read.ts` @24; `step-source.tsx` @62,95,125,165 |
| 03 Descriptor and body-stream lifetime | — | `packages/learn/src/host/storage/stream-course-file.ts` @15,76; existing `tests/integration/course-file-stream.test.ts` is read/run only. |
| 04-A Authoring write and confirmation | — | `packages/learn/src/host/authoring/service/change-course.ts` @12,13; `packages/learn/src/host/authoring/service/update-course.ts` @169; `packages/learn/src/host/authoring/storage/bind-authored-publication.ts` @40; `packages/learn/src/host/authoring/storage/course-update.ts` @40,98; `tests/host/authoring/confirmed-publication.test.ts` @12 |
| 04-B Authoring deletion decision and cleanup | `packages/learn/src/host/authoring/` | `service/decide-course-deletion.ts` @182; `storage/cleanup-course-deletion.ts` @46,110,190,289; `storage/course-deletion-decision.ts` @69,122,181,208,292,318; `storage/course-deletion-inventory.ts` @147,255 |
| 04-C Authoring agents and tools | `packages/learn/src/host/authoring/` | `storage/course-agent-records.ts` @36; `storage/course-conversation-links.ts` @117; `tools/course-question.ts` @69; `tools/read-course-icon.ts` @59 |
| 04-D Host composition and RPC | `packages/learn/src/host/` | `index.ts` @138,209,296,329; `rpc.ts` @79,130,212 |
| 04-E Library read models and query | `packages/learn/src/host/library/` | `model.ts` @146; `service.ts` @72,128; `storage/authored-course-draft.ts` @24; `storage/course-list.ts` @246,291; `storage/current-course-program.ts` @85 |
| 04-F Library delivery and tools | `packages/learn/src/host/library/` | `events/index.ts` @99; `tools/course-requests.ts` @212; `tools/course-tool-answer.ts` @164; `tools/course-tool-error.ts` @136; `tools/register-course-tools.ts` @114 |
| 04-G Materials source flow | `packages/learn/src/host/materials/` | `service/source.ts` @155; `storage/source-snapshot.ts` @216 |
| 04-H Runner changes and restoration | `packages/learn/src/host/practice/service/runner/` | `change-coordinator.ts` @20,35; `change-observation.ts` @17; `change-state.ts` @40; `restore-runner-state.ts` @8 |
| 04-I Runner check exchange and result | `packages/learn/src/host/practice/service/runner/` | `check-output.ts` @20; `check-profile-scope.ts` @14; `check-report.ts` @43; `check-run.ts` @7; `client-exchange.ts` @5 |
| 04-J Runner container and profile controls | `packages/learn/src/host/practice/service/runner/` | `container-run.ts` @29; `container-settings.ts` @16; `container-stop.ts` @30; `profile-controls.ts` @38; `runner-profiles.ts` @12 |
| 04-K Runner check allocation and cleanup | `packages/learn/src/host/practice/service/runner/` | `docker-check-adapter.ts` @32; `docker-check-cleanup.ts` @4; `docker-check-create.ts` @21,42 |
| 04-L Runner check observation | `packages/learn/src/host/practice/service/runner/` | `docker-check-stop-evidence.ts` @24; `docker-check-streams.ts` @15; `report-stop.ts` @5 |
| 04-M Runner profile state and removal | `packages/learn/src/host/practice/service/runner/` | `profile-state.ts` @20,37; `remove-profile.ts` @17,39 |
| 04-N Reading file access and delivery | `packages/learn/src/host/reading/` | `http/course-file.ts` @62,110,150; `storage/course-file-access.ts` @63 |
| 04-O Reading program and step snapshots | `packages/learn/src/host/reading/` | `service/program.ts` @55,115; `service/step.ts` @116; `storage/authored-step-content.ts` @31; `storage/program-snapshot.ts` @28; `storage/step-snapshot.ts` @64,76,246,289,345 |
| 04-P Reading agent snapshot and saved place | `packages/learn/src/host/reading/` | `service/read-agent-course.ts` @100; `storage/agent-course-snapshot.ts` @42,72,99,178; `storage/last-place-write.ts` @42 |
| 04-Q Reading deletion receipts and remnants | `packages/learn/src/host/reading/storage/` | `bind-course-leftovers.ts` @21; `course-cleanup-receipt.ts` @21,31; `course-deletion-files.ts` @64,100,128,176 |
| 05-A Existing source-structure measurement | `scripts/` | `measure.ts` @63,232,331 |
| 05-B Stand command and server code, no stand operation | `scripts/` | `stand.ts` @123,261,364,575,1012,1122; `stand/serve.ts` @122,170 |
| 05-C Client component and mounting helpers | `tests/client/` | `lesson-frame.test.tsx` @111; `library/about-content.test.tsx` @58; `mounted-panel.ts` @41 |
| 05-D Client step helpers | `tests/client/` | `step-material.test.tsx` @91; `step-source-image.test.tsx` @149,461; `step-window.test.tsx` @108 |
| 05-E Appearance and scenario fixtures | `tests/e2e/` | `library-appearance.ts` @152,204,419,501,567,614; `library-fixture-change.ts` @9; `text-step-appearance.ts` @15 |
| 05-F Stand scenario declarations, no stand operation | `tests/e2e/` | `stand.spec.ts` @90,292,397,634,702,773,817,1014,1043,1280 |
| 05-G RPC fixture and package checks | `tests/` | `fixtures/rpc/packages/rpc-fixture/src/client/index.ts` @44,76; `tooling/package.test.ts` @188; `tooling/rpc-fixture-package.test.ts` @34,71 |
| 05-H Sample-course setup | `tests/fixtures/sample-course/` | `publication.ts` @37; `reading-fixture.ts` @164,191,232,337,413; `sample.ts` @106 |
| 05-I Deletion and private-file recovery fixtures | `tests/` | `fixtures/storage/course-crash-profile.ts` @23; `integration/course-deletion-decision.test.ts` @168; `integration/course-deletion-recovery.test.ts` @125,156,267,327,430,442,477; `integration/course-file-references.test.ts` @118; `integration/course-files-downgrade.test.ts` @76,125,144 |
| 05-J Authoring write and publication Host helpers | `tests/host/authoring/` | `change-course.test.ts` @14; `course-update-store.test.ts` @86; `grouped-authored-publication.test.ts` @56,89,123; `update-course.test.ts` @38 |
| 05-K Authoring deletion and links Host helpers | `tests/host/authoring/` | `finish-course-deletion.test.ts` @26; `link-course-conversation.test.ts` @63,88 |
| 05-L Library Host and integration helpers | `tests/` | `host/library/course-agent-wiring.test.ts` @59,85,122,183,222; `host/library/course-tool-visibility.test.ts` @46,86; `host/library/rpc-errors.test.ts` @44,668; `integration/library/diagnostic-projection.test.ts` @86; `integration/library/native-rpc.test.ts` @111,167 |
| 05-M Practice Host helpers | `tests/host/practice/` | `container-run.test.ts` @18; `docker-check-adapter.test.ts` @25; `owned-cleanup.test.ts` @17 |
| 05-N Practice profile and recovery integration helpers | `tests/integration/practice/` | `runner-install-profile.test.ts` @268,351,432; `runner-native-product.test.ts` @158,469; `runner-recovery.test.ts` @854 |
| 05-O Reading HTTP and snapshot helpers | `tests/` | `host/reading/course-file-http.test.ts` @53,570; `host/reading/program-snapshot.test.ts` @32; `host/reading/step-snapshot.test.ts` @70,123; `integration/reading/native-course-file-http.test.ts` @72 |
| 05-P Authoring agent integration helpers | `tests/integration/` | `course-agent-host.test.ts` @99,446; `course-agent-update.test.ts` @113 |
| 05-Q Publication integration helpers | `tests/integration/` | `course-metadata-publication.test.ts` @370,531,643; `course-publication-crash.test.ts` @68; `course-publication-outcomes.test.ts` @191,217 |
| 05-R Host composition test harness | `tests/integration/` | `host-service.test.ts` @211,308,334,391,419,512,587,641,1798 |
| 05-S Reading/storage integration helpers | `tests/integration/` | `reading/sample-course.test.ts` @27,114; `reading/source-records.test.ts` @101,128; `stored-text.test.ts` @42 |
| 05-T Offline stand test harness | `tests/stand/` | `sample-course-command.test.ts` @170; `stop-ownership.test.ts` @40 |
| 05-U Storage-generation overlap, hold before editing | `tests/tooling/` | `storage-generation.test.ts` @34 |
| 06 Config and fixture seam | — | `eslint.config.js` @25; `tests/tooling/lint-config.test.ts` reserved, no finding |

Keep the original named, finding-free regression reservations: `tests/integration/profile-lock.test.ts` and `tests/integration/startup-recovery.test.ts` with 03, and `tests/host/library/library-changes.test.ts` with 04. 02's two and 04's publication regression are assigned in the table. `scripts/package-check/archive.ts` and `eslint.expression-readability.js`, originally examples for 05, have no report. Browser-safe shared source and `scripts/prepare-rpc-protocol.ts` have no report. The generated `packages/protocol-build-only/` remains excluded; the two similarly named maintained paths in the configuration regression are virtual fixture paths, not evaluated files at this head.

### DSL-87 handoff

- **Exact finding collision:** 05-U `tests/tooling/storage-generation.test.ts:33–59`, `liveRecordShapes` (diagnostic `34:1–35:1`). DSL-87 owns replacing its full compiler program and preserving the adjacent live inventory, shape digest and append-only tests at `:61–110`; it may also change the derivation at `:16–31` and related contract inputs. Keep the DSL-88 report assigned, but do not edit the implementation or add a comment to code about to be replaced. Dot should sequence the DSL-87 hunk first and reconcile the location and disposition against the accepted revision; if it survives, assign only the useful-documentation hunk after that. `packages/learn/src/host/storage/generation-history.ts` has no baseline finding and is not an edit assignment.
- **Shared configuration and fixture:** 06 owns `eslint.config.js:23–51` if the config callable needs a change, and the same-block rule/namespace hunk `:146–169` (`01-candidate.patch`); keep DSL-87 test-gate changes separate from those rule declarations and the existing `tests/**` block at `:247–258`. Use a separate JSDoc case block in `tests/tooling/lint-config.test.ts` rather than rewriting the shared setup/helper at `:10–30` or the generated/maintained fixture expectations at `:685–695`.
- **Separate guidance:** DSL-88 owns the comment rule at `AGENTS.md:106` and `docs/agents/refactoring-checklist.md:43` (item 18), plus the JSDoc linting subsection near `docs/LINTING.md:40–48`. DSL-87 owns `AGENTS.md:68–76` and the test-value checklist rows `docs/agents/refactoring-checklist.md:77–84`, plus its own profiling guidance. Keep the static source measurement in `scripts/measure.ts:63,232,331` distinct from any DSL-87 timing/heap tooling. All other 05 test/fixture ranges are potential overlap with DSL-87's suite audit, not confirmed concurrent hunks: compare those exact ranges with its approved change list before edits. Dot serializes the merges and reconciles on fresh main without discarding either Task's checks or evidence.

## Group 2 completion and handoff

- 2026-12-28 UTC — Only comments and Task records changed. Across the 263 original group-2 diagnostics, 159 have an explanation, 71 have a proposed narrowly justified exception, and 33 are held for peers. No suppression, activated rule, new test, product behaviour or mount change. The final original diagnostic in `eslint.config.js` belongs to 06. The precise disposition stays in [02](issues/02-explain-client-control-flow.md#comments), [03](issues/03-explain-storage-lifecycle.md#comments), [04](issues/04-explain-feature-control-flow.md#comments) and [05](issues/05-explain-maintained-tooling.md#comments); a held row is not a resolved finding for final lint.
- Held by peer: DSL-14 has 17 (9 feature, 8 tooling); DSL-79 has 14 (4 Client, 10 tooling); DSL-83 has 1 (sign-in safety); DSL-87 has 1 (`liveRecordShapes`, no edits). At DSL-83 `27c8952fc8859397b1947be5bfb871c22965df31`, the safety edits stay separate from the `loadedFixture` comment inserted before the original `tests/e2e/stand.spec.ts:1280`, adjacent to its separate change at `:1278`. Do not drop either in serial reconciliation. Dot must resolve or accept each pending disposition on the fresh base before the final comparable inventory and rule activation. Keep the 71 exception proposals local and individually verifiable; none was applied by group 2.
- Four serialized two-worker branch runs and the first integrated `pnpm run check` at `9bc6266690e0852c510f974928a40a15b3eda30c` failed with exit 1 only on the unchanged [generation shape test](../../tests/tooling/storage-generation.test.ts) at line 72 (5,000 ms); 2,251 passed and 3 existing skips, offline stage not reached. Prior stages passed. No timeout, selection or coverage setting was changed.
- Standards and Spec reviewed `9bc6266690e0852c510f974928a40a15b3eda30c` against `f5c9b3cd915d4a0c2b8ea8748fd7f721d55457ed`. Standards required archive verification and five comment corrections; Spec flagged four of those comments and requested precise DSL-83 adjacency evidence. The same reviewers confirmed the scoped corrections in `b8cc7c5e4dc5583537918cd7f19068ec723990ee`; no open finding remains after archive verification. No second full review.
- Corrected head `b8cc7c5e4dc5583537918cd7f19068ec723990ee`: `VITEST_MAX_WORKERS=2 pnpm run check` exit 0 (2,252 Node/Client tests passed, 3 existing skips; 121 offline stand-helper tests passed), and `pnpm run check:package` exit 0 (the [manifest](../../packages/learn/package.json) includes the changed RPC source). Review, `git diff --check` and commit lint completed. Sanitized receipts are retained under `.local/task-runs/dsh-learn-roadmap-88/`, with prefixes `02-` through `05-`, `group-2-integrated-check` and `g2-fix-check`. No live stand, vendor check or real model was run.

## Group 3 independent preparation

- 2026-12-28 UTC — [06 successor dispositions](issues/06-enforce-and-verify-documentation.md#comments) retain the original locations without changing the historical ledgers. The 14 released DSL-79 rows (4 Client, 10 tooling) have explanations. Of 71 reviewed exception proposals, 49 have explanations and 22 remain exact proposals without suppressions. The revised group-2 balance is **222 explained / 22 proposals / 19 held**. The 19 remain with DSL-14 (17), DSL-83 (1) and DSL-87 (1). The 06-owned `eslint.config.js:25` explanation, rule, virtual fixtures and separate guidance exist only in the replayable local `06-activation.patch`; the active tree does not enable them.
- Dot must reconcile accepted peer revisions and each exact proposal before activating, then review the comparable final inventory and group-boundary checks. No new baseline scan, changed peer state, or partial activation.

## Not in this Task

- No PRD §11 scenarios, screen or state IDs, Penpot boards or later board parts. [Specification traceability](spec.md#prd-and-screen-traceability) identifies the boundary.
- DSL-87 owns test value, suite costs, generation-check redesign and memory profiling. No duplicate test audit, performance gate, worker changes or changes to its evidence here.
- No product workflow, public contract, storage semantic, design, stand, live-model or product acceptance work. No new parser, compiler program, complexity metric, framework, dependency or lint pipeline.
- The raw inventory and local verification output are evidence, not implementation tickets or committed generated artifacts. Keep them sanitized under `.local/task-runs/dsh-learn-roadmap-88/` in owned worktrees and carry the compact reproducible summary and dispositions in the Task records.
