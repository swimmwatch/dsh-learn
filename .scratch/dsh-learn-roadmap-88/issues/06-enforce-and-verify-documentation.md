# 06: Enable and verify the documentation gate

**What to build:** The ordinary lint gate enforces the approved policy with first-party proof, aligned permanent guidance and evidence that whole-scope repairs are complete.

**Blocked by:** [02: Explain Client control flow](02-explain-client-control-flow.md), [03: Explain the private storage lifecycle](03-explain-storage-lifecycle.md), [04: Explain Host feature and shared control flow](04-explain-feature-control-flow.md), [05: Explain maintained tooling and test helpers](05-explain-maintained-tooling.md) (01 transitively).

**Status:** resolved

**Screens, state IDs, boards:** None; see [spec traceability](../spec.md#prd-and-screen-traceability), lines 63–68.

## Inputs and edit boundary

- [Spec](../spec.md), D1–D5 and fixture expectations, lines 31–52; 01's exact candidate/options and the 02–05 dispositions; [workflow checks and review](../../../WORKFLOW.md#required-checks), lines 153–169 and 186–197.
- Expected code edits: [ESLint configuration](../../../eslint.config.js), lines 126–174, and [its existing configuration fixture](../../../tests/tooling/lint-config.test.ts), lines 10–30 and 685–695. Address any findings in these two own files here using the same evidence and no unrelated refactoring.
- Expected guidance/evidence edits: [agent guide](../../../AGENTS.md#architecture-and-programming-style), lines 98–109; [checklist item 18](../../../docs/agents/refactoring-checklist.md#c-objects-functions-and-names), lines 35–44; [Linting](../../../docs/LINTING.md#tool-configuration), lines 40–68; this ticket's outcome. Coordinate separate hunks with DSL-87 before edits. Planning budget: under 17 KB of documents, 2 code inputs, about 200–260 changed lines across 6 files.

## Acceptance criteria

- [x] Ordinary lint enforces the separate 24-physical-line inclusive presence error on the specified callable scope. Public-only docs still apply below 24, applicable tag checks and complexity 10 are unchanged, and neither presence rule offers placeholder autofix.
- [x] First-party virtual-file fixtures cover 23/24/25, the supported forms, an excluded and a maintained fixture path, unbound callbacks/aggregate length, meaningful documentation, both public and new diagnostics as applicable, no fix and independent complexity. Use the existing configuration seam without a new compiler program.
- [x] Permanent lint guidance, agent guide and checklist item 18 agree about exactly what is measured and what review must still decide. No arbitrary split, boilerplate, blanket disable or lost DSL-87 rule.
- [x] Repeat the 01 inventory over the same authored scope and rule identity/options, record both heads, commands and exit statuses, and reconcile every finding or specific exception. Explain any relevant base or path delta; do not discard either Task's evidence or accept unresolved lint failures.
- [x] Required local checks and independent review are clean on the implementation head at the workflow boundary; hand off a reproducible summary with no product stand, vendor check or real model. Dot serializes the later merge and verifies fresh main.

## Comments

### 2026-12-28 UTC — Independent preparation only; gate remains inactive

Main base `bb0b42191fd10191d8ac6c5db49563fc12194e18`; independent work starts at `05b6d8a0c5b890d761a21837d72f0a5ed47d2f43`. Coordinates below are original ESLint report starts from [01](01-baseline-documentation-policy.md#baseline-evidence), not current line numbers. All refer to `jsdoc-length/require-jsdoc`. This is a successor to the unchanged [02](02-explain-client-control-flow.md#comments) and [05](05-explain-maintained-tooling.md#comments) ledgers, not a rescan.

All 14 released DSL-79 holds now have a JSDoc explanation (4 Client, 10 tooling). All 71 previous exception proposals were re-read: 49 now have an explanation (4 Client, 45 tooling); 22 remain exact proposed exceptions (10 Client, 12 tooling). Group 2 therefore has **222 explained + 22 exact proposals + 19 held = 263**. The remaining original report, `eslint.config.js:25` (`canonicalValidationCode.create`), is separately addressed in the **unactivated** candidate only. No proposal is a suppression, and no held row is resolved by this record.

#### Released DSL-79 reports — 14 explanations

| Original location | Callable and reason |
| --- | --- |
| `packages/learn/src/client/panel.tsx:191` | `coursePane`: ready reading persists through outline refresh; immediate versus deferred heading focus depends on whether the destination has rendered. |
| `packages/learn/src/client/panel.tsx:277` | `aboutPane`: distinguish fallback row metrics from the accepted About summary; prepare destination focus before opening Program. |
| `packages/learn/src/client/reading/step-material.tsx:155` | `ReadyStep`: key source state to displayed material, not newer navigation; recover focus only after a removed action leaves it on the document body. |
| `packages/learn/src/client/reading/step-read.ts:24` | `reconcileStep`: reject an older navigation offer without replacing the material on screen. |
| `tests/client/lesson-frame.test.tsx:111` | `openLesson`: accept the stream before reaching the lesson through the actual selection flow. |
| `tests/client/mounted-panel.ts:41` | `standInRemote`: frames and unary replies are independent; disposal unblocks the frame reader. |
| `tests/client/step-material.test.tsx:91` | `openLesson`: enter with material pending; settle read and frame separately without a timing dependency. |
| `tests/client/step-window.test.tsx:108` | `openStepWindow`: establish the program first; indexed replies permit late resolution or rejection of an abandoned target. |
| `tests/e2e/library-appearance.ts:204` | `checkScrollAndFocus`: put focus in place before shrinking and restore viewport and scroll on failure. |
| `tests/e2e/library-appearance.ts:567` | `checkAboutAppearance`: resize a live About copy to distinguish retained focus from remount focus. |
| `tests/e2e/library-appearance.ts:614` | `checkSampleProgramAppearance`: test the narrow outline's focus handoff before comparing it with the already-open wide outline. |
| `tests/e2e/stand.spec.ts:702` | `checkAboutAndOutlineUpdate`: arm both copies' reads before the edit and catch observation failure while confirmation runs. |
| `tests/e2e/stand.spec.ts:817` | `checkSampleLibrary`: correlate rereads with the same filtered selection and preserve displayed material until replacement. |
| `tests/e2e/stand.spec.ts:1043` | `checkReadingJourney`: prove the keyboard position at source closure and across Next, not just destination visibility. |

DSL-79 had no code delta at the inspected prep tip `d00b6faa76ee84760d12582f94e9d6ae2206f39b`. Recheck explanations if its later code changes these boundaries. The DSL-83 tip `21951a7269131b2fc10f1f8d22e2079badc54e12` adds code after original `tests/e2e/stand.spec.ts:1150` and changes the separate `:1174–1210` safety region; the `:1043–1149` journey only gets a leading JSDoc block. The independent edits do not change the sign-in or safety regions.

#### Former exception proposals — 49 explanations

| Original location | Callable and reason |
| --- | --- |
| `packages/learn/src/client/library/course-items.tsx:44` | `CourseFacts`: finishing material, passing and waiting for a diagnostic are independent facts. |
| `packages/learn/src/client/reading/lesson-frame.tsx:70` | `LessonMarkers`: when a check mark replaces the kind icon, the accessible name must retain the kind. |
| `packages/learn/src/client/reading/outline.tsx:51` | `OutlineModule`: folding the list must not conceal the current module or clear the selected lesson. |
| `packages/learn/src/client/reading/step-source.tsx:62` | `SavedCopy`: retain inspected file facts even when a scoped address or download permission is missing. |
| `scripts/measure.ts:63,331` | `syntaxProgram`: use the closed measured input set; `measure`: separate full file statistics from language-specific analysis and count helper names by distinct path. |
| `scripts/stand.ts:123,1122` | `run`: never forward raw spawn arguments in failure diagnostics; `reset`: refuse unsafe state before deletion and require explicit consent without reading the credentials file. |
| `tests/client/library/about-content.test.tsx:58` | `showCourse`: admit the stream before reading ready About; unmount before disposing. |
| `tests/client/step-source-image.test.tsx:149,461` | `openLesson`: test source state on the same ready copy across notices and visibility; `pendingSources`: return late replies even after observing cancellation. |
| `tests/e2e/library-appearance.ts:152,419,501` | `measureLibrary`: compare paint without inventing progress; `summarize`: bound and redact diagnostic detail; `capturePaneWidths`: assert at observed sizes and retain mismatch evidence. |
| `tests/e2e/text-step-appearance.ts:15` | `checkReadingLayout`: use larger code text to test local overflow without changing the enclosing pane. |
| `tests/e2e/stand.spec.ts:634,1014` | `observeLearnRead`: match origin and operation, redact failure; `checkSavedPdf`: get headers on the issued URL separately from artifact readback. |
| `tests/fixtures/rpc/packages/rpc-fixture/src/client/index.ts:76` | `unary`: native input refusal precedes the handler and differs from a declared handler rejection. |
| `tests/tooling/rpc-fixture-package.test.ts:34,71` | `typecheckClient`: import the packaged generated entry in the consumer; `verifyFixture`: pin the single protocol leaf independently of the archive manifest. |
| `tests/fixtures/sample-course/reading-fixture.ts:164,413` | `verifyFile`: fail ambiguous metadata before reading placement; `seed`: install authority last, and verify rather than repair an existing installation. |
| `tests/integration/course-deletion-decision.test.ts:168` | `controlledDecisionStore`: detect entering the writer independently of attempted mutation. |
| `tests/integration/course-deletion-recovery.test.ts:125` | `decisionsFor`: supply real deciding evidence with a common question binding for approval and refusal. |
| `tests/integration/course-file-references.test.ts:118` | `candidate`: retire staging, then pin substituted provenance to captured metadata identity. |
| `tests/host/authoring/change-course.test.ts:14` | `fixture`: an occupied candidate is not the course's authority. |
| `tests/host/authoring/course-update-store.test.ts:86` | `fixture`: separate admission from the writer acknowledgement and its default persisted state. |
| `tests/host/authoring/grouped-authored-publication.test.ts:56` | `request`: reverse preparation input across an unprepared gap to distinguish it from plan order. |
| `tests/host/authoring/update-course.test.ts:38` | `fixture`: put release in the same trace as publication, preference saves and readback. |
| `tests/host/authoring/link-course-conversation.test.ts:63` | `nativeMetadata`: prove relation using headers and title rather than exposing conversation contents. |
| `tests/host/library/rpc-errors.test.ts:44` | `withAdapter`: drive independent read outcomes through the mount without a native store. |
| `tests/integration/library/diagnostic-projection.test.ts:86` | `substitute`: vary diagnostic rows without changing the plan, and detect any attempted repair. |
| `tests/integration/library/native-rpc.test.ts:111` | `seedPublishedSource`: pin source rows from the test-owned publication because the sample writer cannot accept refs. |
| `tests/host/practice/container-run.test.ts:18` | `fixture`: put foreign and owned objects together so cleanup must prove ownership. |
| `tests/host/practice/docker-check-adapter.test.ts:25` | `inspect`: apply the sent identity guard and substitute values without rewriting the requested template. |
| `tests/integration/practice/runner-install-profile.test.ts:432` | `controlObservations`: supply the deadline independently of runner reports. |
| `tests/integration/practice/runner-native-product.test.ts:469` | `assertInstallation`: match finished-operation controls and fresh ready status separately; save comparison before failure. |
| `tests/host/reading/course-file-http.test.ts:53` | `fixture`: declared size can differ from opened bytes; expose prefix, streaming and release separately. |
| `tests/integration/course-agent-host.test.ts:446` | `verifyLocaleSorting`: keep titles stable across the actual locale comparisons; the separate onboarding mount is untouched. |
| `tests/integration/course-metadata-publication.test.ts:531` | `checkHistory`: compare refusal with reopened original before checking idempotent same-identity replay. |
| `tests/integration/course-publication-crash.test.ts:68` | `expectView`: matching authority alone would not prove the reopened revision still points to the right file bytes. |
| `tests/integration/course-publication-outcomes.test.ts:217` | `withPublication`: stamp before freshness detection; reopen actual authority before recovery touches evidence. |
| `tests/integration/host-service.test.ts:211,587,1798` | `exerciseNativeReading`: separate the generation fence from a single course's newer rows; `expectReopenedPublication`: verify durable bytes, not just the acknowledgement; `loadOwnedPlacement`: bind from classified native readback, not in-memory staging. |
| `tests/integration/reading/sample-course.test.ts:27,114` | `expectReadingCourse`: follow the historical pin through the registered resource without a server; `withReadingFixture`: stamp the adapter's pre-opened store and dispose before home cleanup. |
| `tests/stand/sample-course-command.test.ts:170` | `readAuthoredCourse`: model a revision of just the selected sample, retaining other readback. |
| `tests/stand/stop-ownership.test.ts:40` | `standFixture`: independent fake stop, port and cleanup receipts expose premature success. |

#### Remaining 22 proposed exceptions — no directives

| Original location | Callable | Concrete reason |
| --- | --- | --- |
| `tests/client/library/window.test.tsx:29` | `coursePage` | One literal selected-course result with a substituted title; it does not simulate query, ordering or paging. |
| `packages/learn/src/client/library/about-page.tsx:24` | `AboutReadError` | Direct typed error-to-copy mapping and retry button; recovery and the read live in the caller, not this markup. |
| `packages/learn/src/client/library/course-items.tsx:95` | `CourseRow` | The single compact flag switches heading level, CSS and decorative progress; both forms keep the same About action. |
| `packages/learn/src/client/library/course-items.tsx:120` | `RecentCard` | Projects the already selected lesson and its next title or completed/total fields without choosing the lesson or deriving progress. |
| `packages/learn/src/client/reading/outline.tsx:26` | `FailedOutline` | Declarative unreadable hint and retryable-only button with a supplied pending flag; neither retry scheduling nor outline state is owned here. |
| `packages/learn/src/client/reading/program-page.tsx:34` | `ProgramFailure` | Named message maps and a direct retryable guard account for the markup; it has no retry or error conversion policy. |
| `packages/learn/src/client/reading/program-page.tsx:66` | `ProgramModule` | Renders supplied lesson rows and attaches the supplied diagnostic to its lesson; the owner `ProgramModules` explains the preparation and diagnostic scope. |
| `packages/learn/src/client/reading/step-material.tsx:40` | `FailedStep` | Two explicitly named refusals select guidance and hide retry; Program is an unconditional supplied action, not a recovery workflow here. |
| `packages/learn/src/client/reading/step-material.tsx:81` | `NextStep` | Renders the prepared intent and attaches skipped titles to the action's accessible description; it never chooses a destination. |
| `packages/learn/src/client/reading/step-source.tsx:125` | `SourceContent` | Direct projection of availability, locator and excerpt; fragment kind selects a named description/excerpt heading, with no lookup or retry. |
| `tests/fixtures/sample-course/sample.ts:106` | `pythonCourse` | Synthetic record variants list planned weights and prepared-module texts with fixed IDs; no publication side effects or hidden selection. |
| `tests/fixtures/storage/course-crash-profile.ts:23` | `publication` | One literal single-module publication request; title, basis and supplied step location are fixture fields, not storage operations. |
| `tests/integration/course-deletion-recovery.test.ts:267` | `materialRows` | Three explicit table/key/value records share the supplied owner; no deletion, recovery or storage sequencing occurs here. |
| `tests/host/library/course-agent-wiring.test.ts:85` | `replyFor` | Literal tool reply carries both caller and source event identities directly; it does not perform correlation or agent readiness. |
| `tests/host/library/course-tool-visibility.test.ts:46` | `view` | Fixed empty draft DTO apart from title; its span is the shape under test, not permission logic. |
| `tests/integration/library/native-rpc.test.ts:167` | `expectReading` | Two plain independent expected wire records, with no policy inferred from one reply for use in the other. |
| `tests/host/reading/step-snapshot.test.ts:70` | `content` | Literal text record with explicit step version, presentation revision and version-specific ref. |
| `tests/integration/course-publication-outcomes.test.ts:191` | `seedDraft` | One direct insert of the explicit draft authority envelope, with no condition or later effect. |
| `tests/integration/host-service.test.ts:308` | `seedCourse` | One direct insert of a literal draft envelope keyed by the given course ID. |
| `tests/integration/host-service.test.ts:334` | `seedHealthyReading` | Direct fixture setup only: the named course, inline step and browser icon metadata; no allocation, lookup or conditional behavior. |
| `tests/integration/host-service.test.ts:391` | `expectDamagedInventory` | Declarative warning expectation matrix after a supplied log offset; the keyed and keyless forms are spelled out as independent expected diagnostics. |
| `tests/integration/reading/source-records.test.ts:128` | `seedAuthority` | Directly inserts two explicit fixture records: active course and its numbered plan, with no publication workflow or mutation policy. |

Dot still needs to accept the exact exception set and its treatment at activation. If the agreed gate cannot handle one of these narrowly, bring that callable back to Dot rather than add a path-wide exception, manipulate source shape or accept a failing gate.

#### Unchanged peer holds — 19 reports

| Peer | Original report coordinates and remaining reconciliation |
| --- | --- |
| DSL-14 (9 feature) | `packages/learn/src/host/authoring/service/update-course.ts:169`; `packages/learn/src/host/authoring/storage/course-update.ts:98`; `packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts:289`; `packages/learn/src/host/authoring/storage/course-deletion-inventory.ts:255`; `packages/learn/src/host/index.ts:209,296`; `packages/learn/src/host/library/storage/course-list.ts:246`; `packages/learn/src/host/library/tools/register-course-tools.ts:114`; `packages/learn/src/host/reading/storage/agent-course-snapshot.ts:178`. See [04's original hold ranges](04-explain-feature-control-flow.md#disposition-at-the-original-locations). |
| DSL-14 (8 tooling) | `tests/integration/course-deletion-recovery.test.ts:327,430,442,477`; `tests/host/library/course-agent-wiring.test.ts:59,122,183,222`. See [05's original hold ranges](05-explain-maintained-tooling.md#original-diagnostics-and-dispositions). |
| DSL-83 (1) | `tests/e2e/stand.spec.ts:90`, `signIn` (`:90–125`); the separate safety region `:1174–1210` has no assigned report and remains untouched. |
| DSL-87 (1) | `tests/tooling/storage-generation.test.ts:34`, `liveRecordShapes` (`:33–59`); reassess after the peer replacement and keep both tasks' shared configuration, fixture and guidance hunks. |

### Partial ticket self-check

| Rule or criterion | Code or artifact | Evidence and remaining work |
| --- | --- | --- |
| D1 and criterion 1: independent error rules, unthresholded public-only semantics; single block satisfies both; no placeholder fix; existing tag and complexity gates retained. | `06-activation.patch`: original candidate options, plus JSDoc on `canonicalValidationCode.create`. | The project-config fixture exercises short public, long public, one block, severity, no fix and independent complexity; the active files still match the prep base. |
| D2 and criterion 2: 24 physical lines inclusive in the existing authored scope; native visitors and defaults. | Separate `documentationFixture` case table in the patch; no parser, project, ignore or helper setup changes. | Cases cover 23/24/25 including blank, comment and signature lines; assigned, bound and default-exported functions, object and class methods, maintained fixtures/scripts, generated paths, unbound callbacks and aggregate/type-only shapes. |
| D3 and criterion 3: useful accurate reasons, preserved behavior and evaluation order, no split, blanket disable or new tag policy. | Explanation and exception ledgers above; tracked source edits only explain current behavior. | Ordinary ESLint, formatting, comment-only diff and whitespace evidence; no new application tests for documentation and no dependency tests. |
| D4 and criterion 4: same-scope comparable inventories, exact errors and dispositions; no unresolved failures at activation. | Original 01 evidence unchanged; 14 released holds, all 71 exception proposals, 19 open overlaps and candidate config finding accounted for above. | **Pending:** accepted peer revisions, exact treatment of all remaining proposals, then one final comparable run and reconciliation of current paths, diagnostics (including old-rule/complexity overlap) and exit statuses. No candidate inventory in this slice. |
| D5 and criterion 3: guidance agrees while preserving DSL-87's test-value area. | Distinct AGENTS comment rule, checklist item 18 and linting subsection in the patch only. | Replay/equality check shows only separate prepared hunks; Dot serializes and checks on the accepted base, preserving both tasks. |
| Spec testing, traceability, criterion 5 and workflow: owned fixture, no product changes or stand, final checks and Standards/Spec at the group boundary. | Existing virtual-file project-config seam; scope limited to comments, records and the local candidate. | One focused fixture run; no live stand/model/vendor check, full check, package gate, review, push or merge in this slice. Dot runs the required final checks and review at the actual boundary. |

Receipts in the owned worktree's `.local/task-runs/dsh-learn-roadmap-88/`:

- `06-setup.log`: frozen install and own index both exit 0. `06-input-candidate.patch` is the copied 01 patch; `06-activation.patch` adds the config explanation, fixtures and guidance without changing its options.
- `06-fixtures.log`: one `pnpm exec vitest run --project node tests/tooling/lint-config.test.ts`, 129 passed in one file, exit 0. `06-activation-replay.log`: tested config and fixture diffs unchanged, active config/fixtures/guides restored byte-for-byte, `git apply --check` passes.
- `06-current-eslint.log` and `06-source-format.log`: initial ordinary checks on 45 changed source paths exited 1 solely at `scripts/stand.ts` after moving a comment out of the empty catch. Kept a distinct branch-specific reason in the catch. Both current ESLint with zero warnings and Prettier then exited 0 (`06-current-eslint-rerun.log`, `06-source-format-rerun.log`).
- `06-disposition-scope.log`, `06-peer-paths.log`, `06-dsl14-ranges.log` and `06-commit.log`: exact ledger coverage, unchanged source behavior, scope, peer boundaries, whitespace and commit-message check. The package check belongs to the actual group boundary because Client source comments are in package contents.

### 2026-12-28 UTC — Peer-adjacent comments and approved exception patch

This slice starts at `8eb0244672fa477356ed898e8249739699fb26a9`. The comparison base is still `bb0b42191fd10191d8ac6c5db49563fc12194e18`. Pinned peer inputs: DSL-14 `2ea6f9786b2d32485d390abf784888e9db3924be`, DSL-83 `f2e06b9e3a017c8b585c0caa280a95870e1c2fdb`, DSL-87 `4630c7a617e11caa80ace7645e767e498edb898d`. Of the 19 holds above, **18 now have leading JSDoc** on our branch; no peer behavior was brought in. The new group-2 balance is **240 explained + 22 exact approved exceptions prepared but not applied + 1 still held = 263**. The separately owned config report remains addressed only in `06-activation.patch`.

| Original callable range | Range at pinned peer tip | Successor disposition |
| --- | --- | --- |
| `packages/learn/src/host/authoring/service/update-course.ts:169–204` `publishUpdate` | DSL-14 `169–204` | Number an effective course change, not a draft-only override; capture the acknowledgement before readback. |
| `packages/learn/src/host/authoring/storage/course-update.ts:98–132` `bindPreparation` | DSL-14 `81–115` | Confirm icon metadata first; retire staging only after the authority write. Peer edits are earlier at original `:16`, `:32–38`, `:49–59`. |
| `packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts:289–313` `prove` | DSL-14 `293–317` | Tie fallback evidence to the exact pending decision time; retain the local unknown-write fence. Peer edits `boundCleanup` earlier, at original `:119` and `:122`. |
| `packages/learn/src/host/authoring/storage/course-deletion-inventory.ts:255–287` `takeScope` | DSL-14 `259–291` | Prove owned rows, file placement and absence of external references before returning evidence. Peer insertion after original `:288` stays separate. |
| `packages/learn/src/host/index.ts:209–293` `composeCourseAgent` | DSL-14 `209–293` | Share deletion status and queue across reads, writes and recovery. No change in this range. |
| `packages/learn/src/host/index.ts:296–374` `assembleStore` | DSL-14 `296–374` | Use that deletion status for both publication recovery and leftovers. The callable comparison differs only by our earlier `service` JSDoc; peer edits are outside this assembly. |
| `packages/learn/src/host/library/storage/course-list.ts:246–274` `capture` | DSL-14 `246–274` | Do not attribute ownerless failures to addressed courses or read active dependencies for other states. |
| `packages/learn/src/host/library/tools/register-course-tools.ts:114–169` `tool` | DSL-14 `114–169` | Decode, check lifetime, then dispatch; distinguish those failure phases and preserve caller cancellation. |
| `packages/learn/src/host/reading/storage/agent-course-snapshot.ts:178–217` `capture` | DSL-14 `178–217` | Independent pending deletion overrides the authority lookup; draft authority cannot supply an addressed published module. |
| `tests/integration/course-deletion-recovery.test.ts:327–389` `seedPriorDecision` | DSL-14 `327–389` | Explain why damaged and readable authority carry different proof. Peer edit starts at original `:391`, after this helper. |
| `tests/integration/course-deletion-recovery.test.ts:430–475` `controlledStore` | DSL-14 `429–474` | Isolate before-mutation, after-mutation and read failures over the same retained rows. |
| `tests/integration/course-deletion-recovery.test.ts:442–472` `table` | DSL-14 `441–471` | The after-hook rejects only after the change and its effect have been recorded. |
| `tests/integration/course-deletion-recovery.test.ts:477–512` `controlledFixture` | DSL-14 `476–511` | Share the deciding queue for the first cleanup, then reopen over the same rows with a fresh lifetime. Peer edit at original `:514` starts after this helper. |
| `tests/host/library/course-agent-wiring.test.ts:59–83` `course` | DSL-14 `59–83` | Start with readable draft authority and no published or deleting state to vary pending evidence separately. |
| `tests/host/library/course-agent-wiring.test.ts:122–495` `mountFixture` | DSL-14 `122–495` | Keep tool reply, deciding write and cleanup independently controllable around the production composition. |
| `tests/host/library/course-agent-wiring.test.ts:183–221` `prepareModel` | DSL-14 `183–221` | Bind model-step evidence before emitting a synthetic call and vary the evidence without changing the later invocation. |
| `tests/host/library/course-agent-wiring.test.ts:222–300` `start` | DSL-14 `222–300` | Distinguish the child from the root and emit child settlement before root settlement. |
| `tests/e2e/stand.spec.ts:90–125` `signIn` | DSL-83 `99–140` | Leading comment before original `:90` says only that the selected origin must match and search/fragment must be cleared. Actual peer executable edits at original `:92`, `:96`, after `:98`, `:102` and `:113` remain reserved; they include conditional pre-navigation ownership and an observation-specific return. Keep both when integrating, and leave the separate `:1174–1210` safety region to DSL-83. |

The 16 other DSL-14 ranges are byte-identical to the pinned peer. All 11 changed files merged textually without conflicts in a dry comparison of our files, the baseline and the pinned peer blobs; no peer branch was edited or merged. Retain the earlier independent DSL-79 `checkReadingJourney` comment at original `:1043`, separate from the DSL-83 addition after `:1150`. `tests/tooling/storage-generation.test.ts:34` (`liveRecordShapes`, original `:33–59`) remains held at the DSL-87 pin above: wait for the accepted replacement receipt and reassess that report; no change to this path.

Dot accepted **exactly the 22 callable cases in [the prior table](#remaining-22-proposed-exceptions--no-directives)**. Those cases are the entire set in `06-approved-exceptions.patch`: one `eslint-disable-next-line jsdoc-length/require-jsdoc` immediately before each original diagnosis, with a specific reason from the callable. None had a useful explanation that needed promotion to JSDoc; the remaining cases are straight projections, fixture records or exact expected literals. The patch is local and unactivated. `06-activation.patch` was not changed; `git apply --check` passes for both alone and together. Revalidate exact attachment and unused-directive checks against the accepted final tree; patch replay is not a lint pass.

| Partial rule check | Evidence | Still required at the group boundary |
| --- | --- | --- |
| D3: truthful explanation; no behavior change or size-driven rewrite | `06-slice2-comparison.log`, `06-slice2-scope.log`: pinned bodies, 18 leading blocks, comment-only diff and peer coexistence. `06-slice2-eslint.log` and `06-slice2-format.log`: ordinary ESLint and formatting checks, 11 edited source paths, exit 0. | No application assertion for prose; review accuracy after integrating the accepted peer trees. |
| D1/D2/D4: each approved exception targets only the original length report | `06-approved-exceptions.log` confirms 22 exact original anchors, one narrow directive each, and zero active changes. The five active tooling/guidance files match the prior slice. No rerun of the 129 fixture tests. | Apply only on the accepted tree with the rule, compare the whole-scope inventories, and confirm ordinary lint including unused directives and independent public/complexity checks. |
| D5 and workflow: preserve review gates and peer ownership | One unchanged DSL-87 hold, no push, stand, vendor/model run or peer state change. `06-slice2-commit.log` records whitespace, Conventional Commit lint and active-file equality. | Dot reconciles the replacement and serial integration, then runs the final aggregate/package checks and Standards/Spec on the actual group head. The ticket stays open. |

### 2026-12-28 UTC — DSL-87 replacement confirmed on the accepted pin

- Dot accepted [DSL-87 ticket 06](https://github.com/swimmwatch/dsh-learn/blob/7a7b31471b8015e247bcc2fad00fc10952733973/.scratch/dsh-learn-roadmap-87/issues/06-switch-live-generation-gate.md#L60-L64) at `7a7b31471b8015e247bcc2fad00fc10952733973`. In [the accepted tooling test](https://github.com/swimmwatch/dsh-learn/blob/7a7b31471b8015e247bcc2fad00fc10952733973/tests/tooling/storage-generation.test.ts#L57-L100), `liveRecordShapes` no longer exists. `readFeatureStorageModules` and `strictRecordInputs` implement the replacement; the comment at line 80 explains why a matching parser without a canonical schema must be rejected, not skipped by discovery. Record the original line-34 diagnosis as **removed on the accepted peer pin**. Do not restore the retired callable, add a comment there, or change the replacement. Of the 263 original group-2 reports, 240 have explanations on our branch, 22 have approved but inactive exceptions, and 1 is removed by the accepted peer change. The change is not yet on the checked `origin/main` (`bb0b42191fd10191d8ac6c5db49563fc12194e18`).
- A local object-only comparison of our `66e0ce1390cbc0ddc6c2b60f3cba8849c49f87e4` with the accepted peer produced tree `aa24d9b93e10338f6a305cb3d5c9ade76eb392f9` without conflicts. Both unchanged patches applied in a private Git index, producing candidate tree `d2cdad09e7c6d63529ae2602f1da9d93029752f1`: 22 exact new-rule-only directives, no other suppression, no diff whitespace error. DSL-87's test-value wording and checklist items 36–38 remain intact beside DSL-88's comment guidance and item 18. The two trees are comparison evidence, not merged branches or an enabled gate. The replacement tooling test and the new script are byte-identical to the accepted peer in the simulated candidate.
- The accepted peer adds [scripts/test-memory.ts](https://github.com/swimmwatch/dsh-learn/blob/7a7b31471b8015e247bcc2fad00fc10952733973/scripts/test-memory.ts) and modifies 11 owned JS/TS paths (including the replacement test), listed in `peer-authored-delta.tsv`. The final lint uses the whole maintained authored scope, including the actual added and changed paths at the merged tip. Do not reuse the original path count as the expected final count or introduce exclusions for peer work. Old-rule, complexity and new-rule diagnostics must still be distinguished.
- Local evidence is under `.local/task-runs/dsh-learn-roadmap-88/06-dsl87-pin-7a7b314/`: the accepted receipt, authored delta, isolated tree identifiers, candidate path list and separate guidance diffs. Neither input patch nor the working configuration changed. No ESLint run, test, profiling command, stand or review was started during DSL-87's final measurements. **Next:** wait for Dot's actual merge receipt, fetch and verify the accepted result on fresh main, preserve both sides, then apply the two patches and run the final comparable inventory and mandatory checks/review once at the group boundary.

### 2026-12-28 UTC — Activated on merged DSL-87; comparable inventory

Fresh main is `b75f8f541877847bcea6bb70043d7a4bcee1882b` (PR #152); the own branch fast-forwarded to the integrated `7a2095137548d5a296f0043605f5e869fdc6a9e3` before edits. The actual merged source includes the parser-use witness from `c739b0e851725f3862f702587c7bb3e4d547c498`. `liveRecordShapes` is absent, so its original `tests/tooling/storage-generation.test.ts:34` report was removed by DSL-87, not explained or suppressed here. The test-value guide and checklist are unchanged from fresh main; the witness implementation and opt-in memory script are intact.

Both prepared patches were applied, with the corrections below. All **264 original reports** are accounted for: **240** group-2 explanations, **22** exact group-2 exceptions (and 22 corresponding active directives on the length rule only), **1** group-2 callable removed by DSL-87, and **1** JSDoc explanation in `eslint.config.js` (`canonicalValidationCode.create`, originally at `:25`). No remaining held original report.

All three runs used `pnpm exec eslint . --max-warnings 0 --format json`, the same scope and the same Node 24.22.3, pnpm 11.9.0, ESLint 10.17.0, JSDoc plugin 65.9.1, typescript-eslint 8.77.0 and TypeScript 6.0.3. The final two ran on the integration head named above with the applied patches in its worktree; the corrected run measures the authored files as committed for review.

| Evaluated tree | Evaluated paths / no active reports | Active length / existing / fatal | Suppressed length / existing | Exit |
| --- | ---: | ---: | ---: | ---: |
| [01 before repair](01-baseline-documentation-policy.md#baseline-evidence), `8ffb68620c044c3c70f2955d2c151c0a6a710441` on base `bb0b42191fd10191d8ac6c5db49563fc12194e18` | 438 / 301 | 264 / 0 / 0 | 0 / 3 | 1 |
| Fresh integration with the prepared patches | 439 / 437 | 1 / 4 / 0 | 22 / 3 | 1 |
| Fresh integration with the corrections below | 439 / 439 | 0 / 0 / 0 | 22 / 3 | 0 |

- **Path delta:** 505 tracked authored paths, 66 excluded by unchanged scopes, 439 evaluated (419 have neither active nor suppressed reports). `scripts/test-memory.ts` is the only added evaluated path; none were removed. All 12 authored paths changed by fresh main were evaluated (10 feature storage modules, the tooling generation test and the added script) and are clean in the corrected inventory. The memory script was linted, not run.
- **New length report:** `tests/tooling/storage-generation.test.ts:173:1–174:1` (`historyProblem`). Promote the existing cutover reason to JSDoc and explain verifying ordered generations and both digest-key sets before comparing published history. No test assertions, digests, witness or production behavior changed.
- **Existing-rule reports introduced in the new fixture:** `tests/tooling/lint-config.test.ts:788:56`, `:788:72`, `:798:56` and `:809:68` (`@typescript-eslint/restrict-template-expressions`). Explicit `String(i)` keeps the same generated source texts while complying with typed lint. No setting, threshold or new suppression changed; no active public JSDoc or complexity regression.
- **Suppressed reports:** 22 `jsdoc-length/require-jsdoc` matches in the approved table, with all coordinates and reasons in the original-to-current crosswalk and no unused directives. The existing three are unchanged apart from line shifts: `no-restricted-syntax` at `scripts/stand.ts:146:7–146:23` and `scripts/stand/serve.ts:204:5–204:40`; `no-secrets/no-secrets` at `tests/tooling/lint-config.test.ts:230:5–230:55`. No extra or missing suppressions.
- **Evidence:** `.local/task-runs/dsh-learn-roadmap-88/06-final-scan-{initial,corrected}.{meta,exit,stdout.json,stderr.log,paths.tsv,diagnostics.tsv,summary.json,suppressed-crosswalk.tsv}` and `06-final-scope-check.log`. `06-final-check.*` and `06-final-package.*` name the sequential group checks on the activation commit; `06-final-commit-lint.log` and `06-final-commit.log` track the exact heads and commit checks. Dot owns independent review and the state change, not this implementation record.

| Rule | Code or artifact | Owned check |
| --- | --- | --- |
| D1: independent public and length presence, no placeholder fixer; preserve tags and complexity 10 | Existing shared ESLint block; separate public and length rule options; pinned presets unchanged | The virtual-file table in `tests/tooling/lint-config.test.ts` asserts short and long public, one block, no fix and independent complexity; the corrected inventory retains all rule identities. |
| D2: 24 physical lines inclusive and existing maintained scope, with native visitors and exclusions | `jsdoc-length/require-jsdoc` and the existing virtual ESLint seam | 23/24/25 physical lines; bound, assigned and default-exported callables, object and class methods; exclude aggregate size, type-only and unbound forms; distinguish maintained and generated paths. |
| D3: truthful explanations, exact exceptions and preservation of behavior | Original and successor ledgers above; fixture-only string conversions; local history guarantee documentation; approved next-line directives | Exact suppression reconciliation, ordinary unused-directive enforcement, diff/whitespace, lint fixture cases and existing history checks at their owned boundaries. |
| D4: comparable revisions, commands, all paths and separate dispositions | Preserved 01 receipts and both fresh inventories, with original-to-current coordinates for all suppressed diagnostics | 438 → 439 paths, one actual fresh-main addition, no omission or active findings, and both initial failure and corrected results retained. |
| D5: aligned guide and review, preserve peer policies and merge serially | AGENTS comment rule, checklist item 18 and lint guide; DSL-87 preserved in a separate section | Scope check compares current test-value guidance to fresh main. Dot reviews both axes and coordinates the recorded group checks; no product acceptance, operating stand, vendor check or real model applies. |

### 2026-12-28 UTC — Final review corrections self-check

| Rule | Corrected explanation | Existing evidence |
| --- | --- | --- |
| D3: distinguish pre-answer refusal from an acknowledged answer without changing the decision boundary. | `controlledDecisionStore` checks writer entry separately from table mutation and confirmation rows only for stale, cancelled or malformed intents rejected before recording an answer. `recordOrdinary` records an admitted answer before acknowledging a decline or refusing a later decision. | `the storage boundary refuses stale, cancelled or malformed deciding intents`; `an acknowledged refusal never publishes a decision or reapplies the same tool call`. |
| D3: document actual cleanup and retain the owned failure clue. | `checkScrollAndFocus` restores the captured viewport and sets panel scroll to zero. `checkAboutAppearance` retains the local clue to investigate About layout or panel composition when resizing the open sample fails. | Existing library appearance sequence checks focus and panel scroll, then checks the open About sample and its focused action across the layout change. Test body and assertions unchanged; no browser or stand run. |
| D1–D3 and criterion 2: one truthful positive block satisfies both rules at the unchanged boundary. | `documentedDeclaration` describes fixed increments from local state. The same description remains true when the complexity case adds branches; the generated bodies and independent expected outcomes are unchanged. | Existing project JSDoc and complexity fixture checks 23/24/25, both presence rules, the documented pass and the independent complexity finding. |

Only comments and the positive example's JSDoc text changed under 06. No gate, approved exception, assertion, or fixture behaviour changed. Scoped check receipts are in `.local/task-runs/dsh-learn-roadmap-88/06-review-fix-*`; Dot owns the final comparable inventory and mandatory checks on the final merge head.

- 2026-12-28 — Resolved 06 for [PR #153](https://github.com/swimmwatch/dsh-learn/pull/153). The final full review found four minor Standards findings and two minor Spec findings, with two overlaps and no critical or major findings. The same reviewers checked `10db1bc0c5c960c79304329010001c2d7fd4fc81`; Spec closed both, and Standards closed three and identified one wording detail in the shared fixture. `18e6a239b43847f168d2172bd09142795ec0030d` corrected that minor detail without a second review round; only the synthetic JSDoc description changed. The 22 exceptions and authored scope are unchanged. The PR contains the exact final-head CI-off evidence and the fresh-main merge condition.
