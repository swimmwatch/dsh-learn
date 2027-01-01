# 05: Preview a local build

**What to build:** Ask what a local knowledge-base build would cover and receive a read-only, scoped preview with its remaining work and a truthful condition or estimate.

**Blocked by:** 02, 04.

**Status:** resolved

**Scope:** D2/D4/D5, US-03/04/06, T2/T3. Own `learn_preview:knowledge-base`; 06 consumes it for durable start/resume. No separate confirmation for local builds.

**Screen/state IDs and boards:** None. Chat preview with ready basis or `nothing-to-process`, `processor-not-ready`, `processor-not-selected`; no panel.

## Inputs

- [Spec preview and readiness](../spec.md#d5-operation-interface-and-stopresume) 127–150, 162–172; [preview contract](../../../docs/contracts/creation-materials.md#learn_previewknowledge-base) 2078–2113; [entity coverage](../../../docs/contracts/entities/materials.md#processingpreview) 519–543, 1317–1337.
- [Course tool registry](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L234-L286) 234–286; [native request boundary](../../../packages/learn/src/host/library/tools/course-requests.ts#L290-L343) 290–343 and [ready forwarding](../../../packages/learn/src/host/index.ts#L655-L688) 655–688. [Scoped read pattern](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts#L134-L230) 134–194, 216–230 only if the ordinary local observation is read as a workspace artifact.
- [02's readiness behavior](02-qualify-local-search-pair.md) and [04's eligible snapshot](04-search-eligible-read-material-by-words.md). Read their exact changed symbols before consuming them.

## Expected files

- Planned new: `packages/learn/src/host/materials/service/preview-knowledge-base.ts` (preview and its in-memory basis), `packages/learn/src/host/materials/tools/knowledge-base-requests.ts` (approved variants only), `tests/integration/knowledge-base-preview.test.ts` (existing native tool/temp-store seam). Edit [Host composition](../../../packages/learn/src/host/index.ts) and [native registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts). Estimate: 5 files, about 240–300 lines. The eventual stored remaining-work calculation is supplied to the same owner by 06/11, not baked into a second preview API.

## Acceptance criteria

- [ ] The actual native preview variant validates the addressed course, uses the admitted current material basis and returns model, remaining eligible scope, estimate when supported and the exact local failed checks. `confirmationRequired` is `false`; neither a provider question nor an install or paid action is started.
- [ ] Keep the preview in the invoking authorized conversation with its captured course/versions/results/model basis. A changed basis, different conversation or reopened process cannot reuse the old preview as new authority. Preview itself writes no records or points.
- [ ] A configured pin, a user/model assertion, or one available tool does not mean the pair is ready. Consume the ordinary scoped observation of the two direct tool calls through the existing execution route, and use controlled observations in tests. No persistent installer state, special recipient proof or second transport; the actual build/result producer is 09.

**Smallest check:** existing native tool invocation and temporary store with controlled local-result facts. Verify exact preview variants, estimates or unknown, independent failed checks and zero deciding writes. No vendor probes, replay across different chats or standby service in this ticket.

## Comments

- 2026-12-29 — Ticket self-check at approved base `529838f0cb1aa0d62251c173baeebf86831de2e3`.
  Checked product/fixture tree `df02c753273f52b121430d8c690dbbd2258eda27` before adding this receipt.
  Status stays `ready-for-agent`; the native positive readiness path is not complete.

| Rule | Owner and focused evidence |
| --- | --- |
| AC 1 / D5 / preview contract and native request boundary: address only, closed `request.view`, exact read-only result and typed failures | [Preview adapter](../../../packages/learn/src/host/materials/tools/knowledge-base-requests.ts) through the [native registry](../../../packages/learn/src/host/library/tools/register-course-tools.ts) and [ready forwarding](../../../packages/learn/src/host/index.ts). [Native fixture](../../../tests/integration/knowledge-base-preview.test.ts) `previews only admitted read material on the native route without asserting readiness` covers pre-discovery, sibling and withdrawn callers, missing course, malformed and other variants, forged readiness/consent fields, exact `ProcessingPreview` and native framing. |
| AC 1 / D4 / KB-04/06/07/21: use one admitted snapshot; count only current verified read fragments of the addressed course | [Material facade](../../../packages/learn/src/host/materials/index.ts) consumes [04's same settled search snapshot](../../../packages/learn/src/host/materials/storage/material-search-snapshot.ts) and rechecks it after queue handoff. The mounted fixture moves from empty to one read fragment to exclusion; no text is projected. `withholds stale or oversized scope rather than issuing a partial preview` exercises the adapter's release gate and full-frame bound. G3's authority/settlement matrix is reused by inspection, not rerun. No published portions or unknown parts can exist in this slice; 06/11 own the stored remainder. |
| AC 1 and 3 / US-03/04/06 / D2/D4/D5 / T3 / MAT-34/97/107: resolve local model and recipient, independent failed conditions, no timing before valid measurement, no approval, vendor or paid action | [Preview service](../../../packages/learn/src/host/materials/service/preview-knowledge-base.ts). Mounted fixture checks the exact default pin, null informational provider, zero local fee, `expectedSeconds: null` and `confirmationRequired: false`. `keeps failed checks independent and estimates only from a bounded observed portion` checks two controlled qualification facts, either side alone, explicit disabled model, all three conditions together, empty scope and missing/out-of-bounds samples. Those are projection controls, not evidence that the actual route supplied observations. |
| AC 2 / D5 / T2 / concurrency and data: short-lived exact conversation/course/version/result/model basis; repeat is new; changed, foreign or reopened preview grants nothing | The service keeps one latest display per live Session in the ready store opening for up to one hour, without retaining material bytes. `keeps only the exact short-lived preview of this conversation and opening` checks a foreign conversation/address, a new memory opening, changed version/result/model including restoration, expiry and supersession. The mounted fixture checks new ID after exclusion and unchanged course, result, change and confirmation records. No work-start, points, install, question, lifecycle or data-write port is added. |
| AC 3 / 02 / owner boundary: no readiness from pin, mere tool availability, user/model assertion, arbitrary shell output, or an arbitrary file | [02's shipped recipe](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#verify-the-owned-pair) describes direct owned commands, not a canonical producer. DSH 0.3.0-rc.4 installed `docs/subsystems/tools.md:622–659` and `:1115–1127` describe `tools/result` (frozen native execution and result); `@deepseek-ai/dsh-tool-bash/src/index.ts:196–219,598–650` supplies execution/cwd/exit and generic stdout/stderr, not a verified observation of the two owned vendor calls. Installed `docs/tool-catalog.md:3117–3136` exposes URL-only `web_fetch`, not those authenticated embedding and Qdrant operations. The existing [scoped file](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts#L138) proves containment and observable version, not command provenance. No observation handoff or selector store is mounted; the documented no-selection-record default applies and mounted results fail closed. 09 owns the ordinary scoped producer/consumer proof; an actual selection source is needed for a live words-only selection. No new transport, wrapper or permission is introduced here. |

The focused receipts below are in `.local/task-runs/dsh-learn-roadmap-47/` in this ticket worktree, as separate `.stdout`, `.stderr`, `.exit` files. Commands use `PATH=/home/harness/.local/bin:$PATH`. `paths` denotes the six changed TypeScript files (three within Materials, Host entry, registry and the dedicated fixture); no broader test suite ran.

| Command and scope | Outcome and receipt stem |
| --- | --- |
| `pnpm install --frozen-lockfile` at approved base | Exit 0, `g4-05-install`. |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-preview.test.ts` | Tracer red before registration (native result was an error), exit 1 `g4-05-red`; first green exit 0 `g4-05-first-green`. |
| Same command with `-t 'keeps only the exact short-lived preview'` | Missing retention red 1 `g4-05-basis-red`, green 0 `g4-05-basis-green`; a later red showed an invalidated ID revived after basis restoration, exit 1 `g4-05-basis-revival-red`; fixed in final coverage. |
| Same command with `-t 'keeps failed checks independent'` | No estimate from controlled facts before projection, exit 1 `g4-05-observation-red`; green exit 0 `g4-05-observation-green`. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{service/preview-knowledge-base,tools/knowledge-base-requests}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g4-05-coverage-report tests/integration/knowledge-base-preview.test.ts` | 4 passed; 48/48 branches, 74/74 statements, 13/13 functions, 63/63 lines, exit 0 `g4-05-coverage`. Earlier scoped coverage also passed (46/46 branches), `g4-05-coverage-first`, before the no-revival change. |
| `pnpm exec tsc -p tsconfig.json` | First run found a widened test literal, exit 2 `g4-05-types-first`; corrected final exit 0 `g4-05-types`. |
| `pnpm exec eslint --max-warnings 0 "${paths[@]}"`; `pnpm exec prettier --check "${paths[@]}"` | First lint found method binding, complexity, JSDoc and assertion typing, exit 1 `g4-05-lint-first`; corrected final lint and format exit 0 `g4-05-lint`, `g4-05-format`. |
| `pnpm exec markdownlint-cli2 README.md docs/ARCHITECTURE.md`; `git diff --cached --check` | Markdown: 63 files, zero issues, exit 0 `g4-05-markdown`; Git whitespace exit 0. |

No aggregate, DSH owner profile, stand, live model or vendor check. The coordinator reviews the partial acceptance and the named missing native boundary before activation. Production preview must not be reported as ready-capable until the approved ordinary producer is proved.

### Approved observation-consumer split — 2026-12-29

- The owner confirmed that 05 implements the native consumer now; 09 supplies the real ordinary command-result producer, and 10/T4 proves the combined live path. This replaces the earlier “no observation handoff is mounted” limitation on the **consumer** only. The optional source has no production producer yet. Status remains `ready-for-agent` pending integrated review. Task base `529838f0cb1aa0d62251c173baeebf86831de2e3`, prior ticket commit `069c9dee773afc9b678c56cccd459b36faf4545f`, checked follow-up tree `5dab05ad0d93cca6c681bd168d210d53b2f3b37b` before this receipt.

| Rule | Owner and new consuming evidence |
| --- | --- |
| AC 1/3 / D2/D4/D5 / T3: a real native request can consume independently supplied two-tool results, not request assertions | [Host composition](../../../packages/learn/src/host/index.ts) and [material facade](../../../packages/learn/src/host/materials/index.ts) look up an optional internal source in the native context. [Preview adapter](../../../packages/learn/src/host/materials/tools/knowledge-base-requests.ts) reads already verified facts only after course and material-snapshot authority. [Mounted fixture](../../../tests/integration/knowledge-base-preview.test.ts) `consumes an exact scoped two-tool observation through native preview` supplies controlled facts and observes a normal native frame: no failed checks, independently expected `2.5` seconds for one fragment, and no confirmation. The same fixture checks unchanged result and confirmation records; no new native request fields, registry variants, provider, public endpoint, command call or write port. |
| AC 2/3 / D2/D5 / T2: exact lifetime and scope at consumption and release | The adapter matches the live Session and opening identity, current local working directory, exact course/model/version/result/count pins, and a nonfuture monotonic observation at most five minutes old. The native fixture checks that absent or remote workspace and missing course never consult the source; foreign chat/course/workspace/opening, changed model/version/result, stale/future/malformed receipts, absence, an incomplete pair, a source failure and late workspace changes all withhold readiness. A changed native Session or material snapshot while waiting withholds the entire frame; the second snapshot guard uses 04's original captured authority, not a second snapshot. Native remote dispatch already rejects this unbound tool in DSH 0.3.0-rc.4 (`@deepseek-ai/dsh-tools/src/pipeline.ts:273–293`). |
| AC 1/3 / US-03/04 / D4 / T3: readiness is separate from measurement | The same valid pair with invalid timing stays qualified but reports `expectedSeconds: null`. The existing bounded projection cases stay unchanged in meaning. A preview never qualifies itself from the pin, stdout, caller assertions or stale timing. [Architecture](../../../docs/ARCHITECTURE.md#where-a-change-goes) documents the optional input and the missing producer. |

Receipts remain under `.local/task-runs/dsh-learn-roadmap-47/`. The scoped `paths` here are the five TypeScript files changed in the follow-up: Host entry, material facade, preview service and adapter, and dedicated preview fixture. Commands use `PATH=/home/harness/.local/bin:$PATH`.

| Exact command and scope | Actual outcome and receipt stem |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-preview.test.ts -t 'consumes an exact scoped'` | Red before binding: valid observation returned `processor-not-ready` and no estimate, exit 1 `g4-05-consumer-red`; first green 0 `g4-05-consumer-green`, expanded native controls 0 `g4-05-consumer-expanded`. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{service/preview-knowledge-base,tools/knowledge-base-requests}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g4-05-consumer-coverage-final-report tests/integration/knowledge-base-preview.test.ts` | 5 passed, 72/72 branches, 120/120 statements, 18/18 functions, 102/102 lines, exit 0 `g4-05-consumer-coverage-final`. First scoped run exposed a fixture returning a fresh Session identity in the size check, exit 1 `g4-05-consumer-coverage-first`; fixed in final coverage. |
| `pnpm exec tsc -p tsconfig.json` | First run required the new port in an existing substitute, exit 2 `g4-05-consumer-types-first`; made the dependency optional, corrected check exit 0 `g4-05-consumer-types`. |
| `pnpm exec eslint --max-warnings 0 "${paths[@]}"`; `pnpm exec prettier --check "${paths[@]}"` | Initial lint found import ordering and unused clock binding, exit 1 `g4-05-consumer-lint-first`; intermediate lint import-only exit 1 `g4-05-consumer-lint`. Corrected final lint and format exit 0 `g4-05-consumer-lint-final`, `g4-05-consumer-format-final`. |
| `pnpm exec markdownlint-cli2 docs/ARCHITECTURE.md`; `git diff --cached --check` | Both exit 0, `g4-05-consumer-markdown` and staged whitespace check. |

No aggregate, G3, stand, live model, vendor, actual observation producer or T4 was run. The coordinator owns integration; the authorized 09 owner must supply and prove the ordinary scoped producer before a deployed preview can report positive readiness.

### G4 review corrections — 2026-12-29

Status unchanged. Verified on stable Task/reviewed head `b43689a27da80cb748aa8af6f324bb30b594d929` with corrected code, fixture and architecture tree `7f9a99b3407171835dbba840035a7a009970a030` before this receipt. The earlier self-check rows still cover the unchanged obligations.

| Finding and applicable rule | Owner and focused evidence |
| --- | --- |
| Standards major — exact native inventory and withdrawal | [Mounted Host fixture](../../../tests/integration/course-agent-host.test.ts#L266) now requires literal `learn_preview` in sorted order before withdrawal; still requires an exactly empty native tool list afterward. The existing named withdrawal case passes. |
| Spec major — AC2 / D5 / T2 / [concurrency](../../../docs/contracts/creation-materials.md#learn_previewknowledge-base): confirmed exclusion and restoration must not revive an old display or successful receipt | The [existing observed-write registry](../../../packages/learn/src/host/storage/record-writer.ts) advances a per-course revision before clearing the pending slot of an acknowledged deciding put. The [material row owner](../../../packages/learn/src/host/materials/storage/source-snapshot.ts) supplies only mutable participation, version-selection and transcript fields. The [settled snapshot](../../../packages/learn/src/host/materials/storage/material-search-snapshot.ts) captures this revision inside the existing queue; the preview compares it at release and includes it in retained and observation bases. [Native preview](../../../tests/integration/knowledge-base-preview.test.ts) performs actual exclude/restore without a mismatch probe while a positive receipt is awaited: the delayed frame is refused and a fresh call cannot reuse that receipt. An unrelated course publication and a title-only edit preserve the positive receipt. The retention owner test reads the prior ID after the old pins return with a new revision, without a prior mismatch lookup. |
| Standards and Spec minor — AC3: the substitute must not mint a positive receipt from its lookup input | The native fixture constructs its positive receipt with the fixed Session, independently established material revision, workspace and timestamp. It pins the native opening during an earlier lookup with no receipt. Positive and negative lookups then return only the supplied receipt; nothing is copied from a current lookup or restamped. |
| Standards minor — preview collaborator arguments | [Material composition](../../../packages/learn/src/host/materials/index.ts) and the [preview adapter](../../../packages/learn/src/host/materials/tools/knowledge-base-requests.ts) pass named opening dependencies, leaving only the native request and signal separate. No second route or public port. TypeScript and focused lint pass. |
| Spec minor — preserve the full basis and disclose the frame limit | The [existing native error framing](../../../packages/learn/src/host/library/tools/course-tool-error.ts) has no specific oversized-preview wire code. Keep `TOOL_OUTCOME_UNKNOWN` with the safe `output-too-large` reason and explicit whole-answer size guidance, not a new preview error code or a misleading input/storage error. The preview adapter's oversized test asserts the exact diagnostic and that the previously retained display remains intact. No partial basis, cursor, or new bound. |

The preview still consumes the same verified eligible basis, including its exact numbered version/result pins. The revision covers mutable deciding records that can restore those pins; no change to G3 word results, published gates, persistent data, or events. The observation producer remains 09, and the combined live proof remains 10/T4/Astra. No G5 operation, aggregate, prior-group, stand, vendor or model check ran.

Receipts use `PATH=/home/harness/.local/bin:$PATH`. Each `g4-05-corrections-` stem below has separate sanitized `.stdout`, `.stderr`, `.exit` under `.local/task-runs/dsh-learn-roadmap-47/`. `preview` is `tests/integration/knowledge-base-preview.test.ts`; `withdrawal` is `tests/integration/course-agent-host.test.ts`. `selection` is `^(keeps only the exact short-lived preview|keeps failed checks independent|previews only admitted|consumes an exact scoped|withholds stale or oversized scope|the mounted tools publish one decision, archive only the chosen chat, and preserve other data on withdrawal)`. `paths` is the ten changed TypeScript files in the checked tree.

| Command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm install --frozen-lockfile --offline` | Exit 0, `install`. |
| `pnpm exec vitest run --project node preview -t 'consumes an exact scoped'` | Red at reviewed head plus fixture: both the delayed frame and the old receipt returned `2.5` and ready after exclude/restore, exit 1 `aba-red`. `pnpm exec vitest run --project node preview` then passed five cases, exit 0 `aba-green`. |
| `pnpm exec vitest run --project node withdrawal -t 'the mounted tools publish one decision, archive only the chosen chat, and preserve other data on withdrawal'` | Review reported red on the missing literal. After the fixture correction one passed, two out of scope, exit 0 `withdrawal`. |
| `pnpm exec vitest run --project node preview -t 'withholds stale or oversized scope'` | Before the size hint, red on generic empty details, exit 1 `size-red`. The case passes in final coverage. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{service/preview-knowledge-base,tools/knowledge-base-requests}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g4-05-corrections-coverage-final-report preview withdrawal -t "$selection"` | 6 passed, 2 out of scope, exit 0 `coverage-final`; 72/72 branches, 125/125 statements, 19/19 functions, 108/108 lines. |
| Same command and selection, with `--coverage.include 'packages/learn/src/host/{storage/record-writer,materials/storage/material-search-snapshot,materials/storage/source-snapshot,library/tools/course-tool-error}.ts'` and `g4-05-corrections-owner-coverage-final-report` | 6 passed, 2 out of scope; full coverage of these shared files was not expected from only these cases (160/390 branches): unchanged global thresholds make the diagnostic command exit 1, `owner-coverage-final`. The prior run also exited 1, `owner-coverage`. Comparing the final LCOV against added lines (`g4-05-corrections-changed-coverage.py`, the four same files) passes, exit 0 `changed-coverage`: 12/12 measured changed branches and 16/16 measured changed lines. No coverage setting changed. |
| `pnpm exec tsc -p tsconfig.json`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths` | Initial lint found named-parameter docs, method binding and assertion typing, exit 1 `lint`. Final all exit 0: `types-final`, `lint-final`, `format-final`. |
| `pnpm exec markdownlint-cli2 docs/ARCHITECTURE.md .scratch/dsh-learn-roadmap-47/issues/05-preview-a-local-build.md`; `pnpm run lint:commit` on the correction message; `git diff --check` | Markdown: 64 files, zero issues, exit 0 `markdown-final`; commit message exit 0 `commit-message`; staged and committed whitespace checks pass. |

Coordinator: route this correction to the original reviewers and run the corrected integration gate only after their recheck.

- 2026-12-29 — Standards and Spec reviewed `529838f0..b43689a2` and rechecked only the affected
  lines in `7bbc97ac`. Standards closed the native inventory/withdrawal major and both fixture
  and dependency-shape minors. Spec closed the restored-basis major and both the independent
  witness and bounded-answer minors. No open findings. The same reviewers matched the focused
  six-test receipt and unchanged separate scope/coverage evidence. Main `50196545` was merged with
  no overlap with the reviewed Task paths.
- 2026-12-29 — The locked check on `2ef62cf7` passed types and stopped in lint (exit 1): the
  materials facade exported `KnowledgeBasePreviewRequest` without an external consumer. Removed
  that re-export only; the native adapter still owns the type and the facade uses it internally.
  The first full run never reached build or tests. Its receipts are retained; rerun the same gate.
- 2026-12-29 — The locked run on `bfddab03` passed all 3,168 selected tests and found one
  uncovered branch (10,216/10,217): the facade's default getter for a missing collaborator.
  Every mounted opening already supplies a getter that may return no observation, and the native
  preview fixture independently verifies this outcome. The facade now requires that getter rather
  than representing absence twice. The direct text fixture supplies its existing unused-operation
  guard; no assertion, mounted behavior, coverage floor or timeout changes.
- 2026-12-29 — Resolved with G4. [Both reviews, activation and the locked check](../map.md#group-4-check-receipts)
  are recorded. The final candidate `06c4d696` passed with unchanged floors. Controlled observations
  prove the native consumer, not a live vendor path. The actual producer and product evidence
  remain with 09 and 10/T4 respectively.
