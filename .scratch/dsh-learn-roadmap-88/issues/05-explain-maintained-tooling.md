# 05: Explain maintained tooling and test helpers

**What to build:** Resolve actionable findings in first-party tooling, tests and fixtures without changing what the project checks, builds or accepts.

**Blocked by:** [01: Baseline the documentation policy](01-baseline-documentation-policy.md).

**Status:** resolved

**Screens, state IDs, boards:** None; see [spec traceability](../spec.md#prd-and-screen-traceability), lines 63–68.

## Inputs and edit boundary

- [Spec](../spec.md), D2–D5 and testing boundaries, lines 34–37 and 41–52; [What to test](../../../AGENTS.md#what-to-test), lines 68–76; [DSL-87 scope](../../dsh-learn-roadmap/issues/87-test-suite-efficiency.md#scope), lines 31–36; 01's exact tooling and fixture assignment.
- Starting source candidates and expected edits if found: [archive checks](../../../scripts/package-check/archive.ts), lines 94–148, and [owned expression rule](../../../eslint.expression-readability.js), lines 61–151. Other bounded assignments may come from maintained scripts, protocol-build source and test helpers; use the concrete paths and ranges from 01, not a bulk test rewrite.
- [Archive regressions](../../../tests/tooling/package-check.test.ts), lines 56–91 and 138–172, and [logical operand fixture](../../../tests/tooling/lint-config.test.ts), lines 10–37 and 100–149, are the existing seams for those examples. The latter is read/run only in this ticket: 06 owns its edits and edits to the ESLint configuration. Also leave the regression files reserved by 02–04 to their owners. Changes to package-check fixtures need a demonstrated regression gap. Record the outcome in this ticket. Planning budget: under 12 KB of documents, about 4–6 code inputs, 120–250 lines across at most 6 files.

## Acceptance criteria

- [x] Assigned first-party findings are resolved or individually justified; generated fixtures, vendor source and excluded paths remain excluded.
- [x] Preserve command inputs and outcomes, fixture meaning and gate decisions; retain independent expected literals. Add no extra compiler/program creation, benchmark or vendor check.
- [x] Existing targeted tooling regressions cover any owned behaviour touched by a simplification; pure comment changes get no new tests.
- [x] Report exact dispositions and coordinate any overlap with DSL-87 before changing a shared hunk. No test-value redesign, generation-check redesign, timeout/coverage change or profiling.

## Comments

- 2026-12-28 — Resolved 05's approved scope. The original Spec reviewer confirmed the exact DSL-83 adjacency record after correction; no new tests or stand operation. The 57 proposed exceptions and 20 held rows remain available to ticket 06 without changing their dispositions. DSL-87's `liveRecordShapes` remains untouched. See [group 2 handoff and checks](../map.md#group-2-completion-and-handoff).

### Original diagnostics and dispositions

Original baseline lines from [01's assignments](../map.md#baseline-assignments-for-dot), not the post-edit line numbers. All rows refer to `jsdoc-length/require-jsdoc`: 123 findings in 57 paths, 46 explained, 57 precise exceptions and 20 held. **Exception** means the particular callable already communicates the reason through the listed evidence; it does not authorize a blanket exclusion. **Held** means untouched and pending peer reconciliation by Dot before 06 can decide the final treatment. No suppression was added. No behaviour was simplified: the diff changes comments only.

| Batch | Path | Lines | Disposition | Concrete reason |
| --- | --- | --- | --- | --- |
| 05-A | `scripts/measure.ts` | 63 | Exception | `syntaxProgram` already explains the closed source set above the host overrides; filesystem or installed/generated sources cannot affect the measurement. |
| 05-A | `scripts/measure.ts` | 232 | Explained | `scanScripts` counts a module edge separately from actual use; merely forwarding an export is not a consumer. |
| 05-A | `scripts/measure.ts` | 331 | Exception | `measure` is a named report assembly: size distribution, per-role counts and syntax metrics come from visible code without a hidden execution or profiling policy. |
| 05-B | `scripts/stand.ts` | 123 | Exception | `run` already explains raw spawn-error privacy and the safe operation label at the two relevant failure branches. |
| 05-B | `scripts/stand.ts` | 261, 364, 575, 1012 | Explained | `installArchive` advances the rollback pointer after verification; `startProcess` holds the Linux lifecycle slot after uncertain launch publication; `update` validates before downtime and restores launcher and archive; `stop` separates disposable launcher ownership from the lasting unit's responsibility. |
| 05-B | `scripts/stand.ts` | 1122 | Exception | `reset` shows the lasting/not-stopped refusal paths and already explains the explicit discard flag; the confirmation text identifies what is retained. |
| 05-B | `scripts/stand/serve.ts` | 122, 170 | Explained | `listenForStop` binds only as group leader and acknowledges after child closure; `startChild` keeps the signed URL separate from the log and flushes before acknowledging. |
| 05-C | `tests/client/lesson-frame.test.tsx` | 111 | Held | DSL-79 `openLesson`, 111–135, mounts through real selection and supplies the frame owner for the layout/focus cases. |
| 05-C | `tests/client/library/about-content.test.tsx` | 58 | Exception | `showCourse` injects only the ready reply, scopes assertions to About and uses explicit `finally` teardown; no pending-state policy is hidden here. |
| 05-C | `tests/client/mounted-panel.ts` | 41 | Held | DSL-79 `standInRemote`, 41–144, is the shared injected read and frame-delivery seam for delayed Program/step replies. |
| 05-D | `tests/client/step-material.test.tsx` | 91 | Held | DSL-79 `openLesson`, 91–130, owns deferred step replies and the pending material setup. |
| 05-D | `tests/client/step-source-image.test.tsx` | 149, 461 | Exception | `openLesson` explicitly waits for ready material before source/image assertions; `pendingSources` exposes indexed replies and their abort signals for the independent source-dialog retry/late-result assertions. |
| 05-D | `tests/client/step-window.test.tsx` | 108 | Held | DSL-79 `openStepWindow`, 108–144, lets the tests order target loads and same-step presentation responses at the window boundary. |
| 05-E | `tests/e2e/library-appearance.ts` | 152, 419, 501 | Exception | `measureLibrary` names the paint comparisons and already explains the intentional zero-progress proxy; `summarize` already states the diagnostic disclosure bounds; `capturePaneWidths` records target/actual match and visibly restores both pane and viewport in `finally`. |
| 05-E | `tests/e2e/library-appearance.ts` | 204, 567, 614 | Held | DSL-79 `checkScrollAndFocus` 204–232, `checkAboutAppearance` 567–612 and `checkSampleProgramAppearance` 614–674 assert library scroll/focus, About summary/focus geometry and destination heading/outline focus. |
| 05-E | `tests/e2e/library-fixture-change.ts` | 9 | Explained | `changeSample` waits for child close so redaction can use complete captured output even when execution fails. |
| 05-E | `tests/e2e/text-step-appearance.ts` | 15 | Exception | `checkReadingLayout` is the ready-material matrix (code, images, overflow); its existing comment explains the deliberate text-size change for the horizontal reflow case. |
| 05-F | `tests/e2e/stand.spec.ts` | 90 | Held | DSL-83 sign-in ownership/origin, 90–105 inside `signIn` 90–125. The continuation/read-only safety range at base lines 1174–1210 is also untouched. |
| 05-F | `tests/e2e/stand.spec.ts` | 292, 397, 773, 1280 | Explained | `captureCourseResults` and `captureDiscardResult` retain redacted partial evidence; `trackNativeChat` keeps the opaque original identity in the page; `loadedFixture` distinguishes advertising an entry from loading bytes that match the installed fixture. The fresh DSL-83 revision `27c8952fc8859397b1947be5bfb871c22965df31` touches base line 1278, adjacent to the separate `loadedFixture` comment insertion before base line 1280. The insertion leaves line 1278 unchanged. |
| 05-F | `tests/e2e/stand.spec.ts` | 634, 1014 | Exception | `observeLearnRead` makes the operation/origin, abortable observation and typed success checks explicit; `checkSavedPdf` already explains the separate HEAD policy check on the exact download URL and asserts filename and bytes. |
| 05-F | `tests/e2e/stand.spec.ts` | 702, 817, 1043 | Held | DSL-79 `checkAboutAndOutlineUpdate` 702–771, `checkSampleLibrary` 817–980 and `checkReadingJourney` 1043–1149 cover About return focus, keeping material during presentation replacement, and focus/scroll on reading navigation. |
| 05-G | `tests/fixtures/rpc/packages/rpc-fixture/src/client/index.ts` | 44 | Explained | `createProbe` tracks the handled cursor across carrier loss and retains the old unary binding to prove withdrawal. |
| 05-G | `tests/fixtures/rpc/packages/rpc-fixture/src/client/index.ts` | 76 | Exception | `unary` reports the three named outcomes with independent exact wire predicates; its existing comment explains the deliberately malformed call. |
| 05-G | `tests/tooling/package.test.ts` | 188 | Explained | `verifyPackedLibrary` uses the extracted package to check public runtime and type resolution rather than workspace source. |
| 05-G | `tests/tooling/rpc-fixture-package.test.ts` | 34, 71 | Exception | `typecheckClient` spells out compile expectations for unary, stream and malformed input in its generated-client probe; `verifyFixture` pins the archive manifest and already explains the pure protocol leaf vs. Host bundling distinction. Neither DSL-87 candidate range was edited. |
| 05-H | `tests/fixtures/sample-course/publication.ts` | 37 | Explained | `isChanged` requires the exact completed revision rather than treating allocated version numbers as publication evidence. |
| 05-H | `tests/fixtures/sample-course/reading-fixture.ts` | 164, 413 | Exception | `verifyFile` asserts an unambiguous owner-bound metadata row and exact file bytes; `seed` already explains why the final authority is last and explicitly rejects partial or extra fixture rows. |
| 05-H | `tests/fixtures/sample-course/reading-fixture.ts` | 191, 232, 337 | Explained | `seedRows` verifies without overwriting on repeat; `seedSources` preserves an older version pin; `seedContent` keeps the extended text file-backed for the full reading path. |
| 05-H | `tests/fixtures/sample-course/sample.ts` | 106 | Exception | `pythonCourse` carries authored fixture data; its prepared-module IDs, literal exercise texts and empty alternative express the contrast without a separate execution rule. |
| 05-I | `tests/fixtures/storage/course-crash-profile.ts` | 23 | Exception | `publication` is a complete synthetic single-module request: basis, repeated identity and exact text are visible in one data record, not an orchestration path. |
| 05-I | `tests/integration/course-deletion-decision.test.ts` | 168 | Exception | `controlledDecisionStore` names the unexpected deciding mutation and exposes separate assertions for no writer, table mutation or confirmation row. |
| 05-I | `tests/integration/course-deletion-recovery.test.ts` | 125, 267 | Exception | `decisionsFor` binds the real decision to a single explicit fixture question/caller and approved/declined answers; `materialRows` is the three-family owned-row matrix with explicit ownership and keys. |
| 05-I | `tests/integration/course-deletion-recovery.test.ts` | 156 | Explained | `seedPlacements` keeps the four on-disk proof shapes distinct for native deletion. |
| 05-I | `tests/integration/course-deletion-recovery.test.ts` | 327, 430, 442, 477 | Held | DSL-14 `seedPriorDecision` 327–389 feeds the reserved locked upgrade cases; `controlledStore` 430–475 (including `table` 442–472) and `controlledFixture` 477–512 feed the adjacent uncertainty matrix starting at 712, within the reserved 678–717 range. |
| 05-I | `tests/integration/course-file-references.test.ts` | 118 | Exception | `candidate` already explains why staging is retired up front; the injected proof uses the captured metadata identity explicitly, not the live placement's staged state. |
| 05-I | `tests/integration/course-files-downgrade.test.ts` | 76, 125, 144 | Explained | `seed` commits the newer reference before altering the stamp; `verifyDowngrade` reopens the newer inventory for readback; `startOlder` explicitly distinguishes readable public data from mutation/cleanup authority. |
| 05-J | `tests/host/authoring/change-course.test.ts` | 14 | Exception | `fixture` separates candidate allocation from the authority number and captures distinct `change:` and `course:` events for the ordering assertions. |
| 05-J | `tests/host/authoring/course-update-store.test.ts` | 86 | Exception | `fixture` directly exposes the writer acknowledgement, mutation gate and persisted rows; tests can override those named seams without a hidden timing rule. |
| 05-J | `tests/host/authoring/grouped-authored-publication.test.ts` | 56 | Exception | `request` is a literal plan with an empty module and prepared modules deliberately listed last-first; it keeps short and long text inputs independent. |
| 05-J | `tests/host/authoring/grouped-authored-publication.test.ts` | 89, 123 | Explained | `fixture` records storage, file verification and notification together; `table` separates first step durability from its acknowledgement. |
| 05-J | `tests/host/authoring/update-course.test.ts` | 38 | Exception | `fixture` names every observable stage (`prepare`, `change`, `course`, `profile`, `enter`, `release`, `readback`); release is visibly in `finally`. |
| 05-K | `tests/host/authoring/finish-course-deletion.test.ts` | 26 | Explained | `fixture` obtains a real acknowledgement through the decision boundary before using the finisher. |
| 05-K | `tests/host/authoring/link-course-conversation.test.ts` | 63 | Exception | `nativeMetadata` names owner, side-chat, delegated and unrequested cases, and directly asserts only title metadata is read. |
| 05-K | `tests/host/authoring/link-course-conversation.test.ts` | 88 | Explained | `fixture` varies failure by table to distinguish link refusal from failed promotion. |
| 05-L | `tests/host/library/course-agent-wiring.test.ts` | 59, 122, 183, 222 | Held | DSL-14 `course` 59–83 seeds `mountFixture` 122–495 used in the reserved wiring cases at 509–553; `prepareModel` 183–221 and `start` 222–300 are nested in that same fixture. |
| 05-L | `tests/host/library/course-agent-wiring.test.ts` | 85 | Exception | `replyFor` is the deletion reply record, with source event and root tool-call identity directly bound in its fields; it does not own readiness or onboarding. |
| 05-L | `tests/host/library/course-tool-visibility.test.ts` | 46 | Exception | `view` lists the exact draft response fields and remains empty where the visibility fixture has no data. |
| 05-L | `tests/host/library/course-tool-visibility.test.ts` | 86 | Explained | `exercise` makes the registered tools and prompt contribution independently withdrawable within one context. |
| 05-L | `tests/host/library/rpc-errors.test.ts` | 44 | Exception | `withAdapter` passes the named read substitutes and disposes that mount in `finally`; it has no extra lifecycle handoff. |
| 05-L | `tests/host/library/rpc-errors.test.ts` | 668 | Explained | `withSimulatedOpening` drives the actual readiness handoff without the profile backend. |
| 05-L | `tests/integration/library/diagnostic-projection.test.ts` | 86 | Exception | `substitute` explicitly exposes the course/plan/diagnostic rows and records reads while rejecting every mutation. |
| 05-L | `tests/integration/library/native-rpc.test.ts` | 111, 167 | Exception | `seedPublishedSource` already explains the fixture writer's missing ref seam and manual pin; `expectReading` is a pair of literal step/source DTO assertions with no hidden order dependency. |
| 05-M | `tests/host/practice/container-run.test.ts` | 18 | Exception | `fixture` carries a deliberately foreign container next to the newly labeled run and exposes both the driver calls and inventory for ownership assertions. |
| 05-M | `tests/host/practice/docker-check-adapter.test.ts` | 25 | Exception | `inspect` verifies the exact ID guard; its existing comment explains substitution of Docker values without rewriting the requested literal projection. |
| 05-M | `tests/host/practice/owned-cleanup.test.ts` | 17 | Explained | `substitute` allows ownership to change after inspection but before stop or remove. |
| 05-N | `tests/integration/practice/runner-install-profile.test.ts` | 268, 351 | Explained | `controlDocker` pairs stop evidence with the same child's exit; `launch` distinguishes pull diagnostics from controls that wait for input closure. |
| 05-N | `tests/integration/practice/runner-install-profile.test.ts` | 432 | Exception | `controlObservations` lists pass, failed assertion, language syntax error, runtime error, timeout and caller-supplied final outcome in consumption order. |
| 05-N | `tests/integration/practice/runner-native-product.test.ts` | 158 | Explained | `qualifyAndClean` preserves an install failure while proving and attempting owned cleanup before deleting its private home. |
| 05-N | `tests/integration/practice/runner-native-product.test.ts` | 469 | Exception | `assertInstallation` records expected vs. actual controls and explicitly verifies installed digest, architecture, non-emulation and readiness timestamp. |
| 05-N | `tests/integration/practice/runner-recovery.test.ts` | 854 | Explained | `completingDocker` exposes the exact input/deadline and owned evidence ordering for recovery. |
| 05-O | `tests/host/reading/course-file-http.test.ts` | 53 | Exception | `fixture` exposes independent open, prefix, stream and dispose spies backed by deterministic bytes; the served range is spelled out directly. |
| 05-O | `tests/host/reading/course-file-http.test.ts` | 570 | Explained | `binding` swaps raw authority without reopening the handler. |
| 05-O | `tests/host/reading/program-snapshot.test.ts` | 32 | Explained | `fixture` deliberately refers to an older composition through the active plan to catch a newest-number assumption. |
| 05-O | `tests/host/reading/step-snapshot.test.ts` | 70 | Exception | `content` is the typed record for a labeled revision, with the version-specific reference explicit in the literal block. |
| 05-O | `tests/host/reading/step-snapshot.test.ts` | 123 | Explained | `seed` distinguishes published history from staged and foreign versions present in raw storage. |
| 05-O | `tests/integration/reading/native-course-file-http.test.ts` | 72 | Explained | `seedImage` binds a concrete published use because metadata alone cannot authorize browser delivery. |
| 05-P | `tests/integration/course-agent-host.test.ts` | 99 | Explained | `deletion` makes the two approvals overlap, permitting only the first to decide. |
| 05-P | `tests/integration/course-agent-host.test.ts` | 446 | Exception | `verifyLocaleSorting` gives explicit English fallback, Swedish and unrecognized-language ordering pairs; it ends at 480 before DSL-14's separate native mount at 484–525. |
| 05-P | `tests/integration/course-agent-update.test.ts` | 113 | Explained | `nativeRead` puts the icon at the native caller's working-directory seam; it is not the onboarding mount. |
| 05-Q | `tests/integration/course-metadata-publication.test.ts` | 370, 643 | Explained | `authoredPublicationFixture` pairs separate boundary histories with reopen evidence; `expectView` follows one exact revision through plan, composition and stored text. |
| 05-Q | `tests/integration/course-metadata-publication.test.ts` | 531 | Exception | The `checkHistory` callback explicitly proves that a different creation key is rejected and replay with the same key preserves the original title and foreign row. |
| 05-Q | `tests/integration/course-publication-crash.test.ts` | 68 | Exception | `expectView` directly follows numbered pointers through persisted plan and composition to the actual reopened file bytes. |
| 05-Q | `tests/integration/course-publication-outcomes.test.ts` | 191, 217 | Exception | `seedDraft` is the explicit draft authority envelope; `withPublication` already explains creating the fixture file before freshness detection and reading native authority before recovery touches leftovers. |
| 05-R | `tests/integration/host-service.test.ts` | 211, 308, 334, 391 | Exception | `exerciseNativeReading` asserts read-only bad stamps and per-course refusal without poisoning the other course; `seedCourse` is the exact draft row; `seedHealthyReading` supplies only the named inline step and browser icon metadata; `expectDamagedInventory` explicitly pins both redacted and key-addressable warnings. |
| 05-R | `tests/integration/host-service.test.ts` | 419, 512, 641 | Explained | `reopenDamagedInventory` isolates startup warnings; `exerciseNativePublication` holds the durable-write acknowledgement to prove observer/drain ordering; `prepareLeftoverFixture` pairs blocked and removable scopes. |
| 05-R | `tests/integration/host-service.test.ts` | 587, 1798 | Exception | `expectReopenedPublication` pins records, pointers and bytes after reopen; `loadOwnedPlacement` explicitly writes and classifies metadata before binding the owned file location and closes the native store in `finally`. |
| 05-S | `tests/integration/reading/sample-course.test.ts` | 27, 114 | Exception | `expectReadingCourse` pins navigation, source availability and PDF content, with an existing comment explaining direct resource invocation; `withReadingFixture` already explains the pre-opened store stamp and explicitly disposes before home cleanup. |
| 05-S | `tests/integration/reading/source-records.test.ts` | 101 | Explained | `withSourceStore` releases the profile lock only after native-store cleanup, including failed assertions. |
| 05-S | `tests/integration/reading/source-records.test.ts` | 128 | Exception | `seedAuthority` is a known active authority pointing to the plan containing the exact injected material pins. |
| 05-S | `tests/integration/stored-text.test.ts` | 42 | Explained | `withText` keeps authoring and storage readback at the same owned directory and generation fence. |
| 05-T | `tests/stand/sample-course-command.test.ts` | 170 | Exception | The `readAuthoredCourse` substitute distinguishes only the selected sample's version and revised text, leaves other samples unchanged, and returns a literal missing result. |
| 05-T | `tests/stand/stop-ownership.test.ts` | 40 | Exception | `standFixture` supplies pure effect overrides and independently named cleanup receipts; no real signal, port or stand is involved. |
| 05-U | `tests/tooling/storage-generation.test.ts` | 34 | Held | DSL-87 owns `liveRecordShapes` (reserved 33–59) and its full-program replacement; Dot must compare the exact diagnostic with the accepted peer revision. |

### Ticket self-check

| Rule | Code or artifact | Test or direct evidence |
| --- | --- | --- |
| Criterion 1; D2: stick to 01's 24-physical-line named callable inventory and maintained path scope | Ledger 05-A–U; [baseline assignments](../map.md#baseline-assignments-for-dot) | Match every original path and line to one row; no candidate scan, generated output, vendor code, scope or ignore changes. |
| Criterion 1; D3: useful explanations or exact reasons where local comments, literals or assertions already explain the finding | Documentation edits and ledger | Inspect each changed callable and every exception; `05-tag-lint.*` checks the existing tag rules on edited files only. No placeholder prose, extra tag requirements or blanket disable. |
| Criterion 2; D1/D3: preserve input, output, errors, state, evaluation/write order, independent literals and all existing gates | Comment-only JS/TS diff; configuration and fixtures intact | Compare original and edited code ignoring comments; use the unchanged ordinary aggregate check. No code to restructure, no threshold-driven split or compression, no new compiler program. |
| Criterion 3; [testing boundaries](../spec.md#testing-decisions); [What to test](../../../AGENTS.md#what-to-test): closest existing owned regression for any logic change, no tests for prose and no vendor tests | No changed test body; archive and logical-operand regression seams not edited | Existing assertions, fixtures, timeout/coverage values and test selection remain; no new targeted test needed. |
| Criterion 4; D4: baseline evidence is comparable and every original finding remains tracked | [01 evidence](01-baseline-documentation-policy.md#baseline-evidence) and this ledger | Original coordinates retained for explanations, exceptions and peers alike; final same-scope scan and exception implementation are reserved to 06. |
| Criterion 4; D5; [DSL-87 scope](../../dsh-learn-roadmap/issues/87-test-suite-efficiency.md#scope): coordinate exact overlaps, no generation redesign, profiling or pruning | Held ledger rows and unchanged adjacent RPC package candidates | Report pending ranges to Dot; no peer, map, guidance, configuration or lint fixture edits. |
| [Screen traceability](../spec.md#prd-and-screen-traceability): no product, screen, manual acceptance or live check | Only tooling/test comments and the ticket | No stand/browser operation; ordinary offline helper tests are only the unchanged aggregate stage. |
| [Required checks](../../../WORKFLOW.md#required-checks): integrate current Task tip, preserve actual results, check diff and lint commit | Local `05-merge.*`, `05-check.*`, `05-diff-check.*` and `05-commit-lint.*` receipts | One serialized `VITEST_MAX_WORKERS=2 pnpm run check`; no package gate for unchanged package contents, no push. |
