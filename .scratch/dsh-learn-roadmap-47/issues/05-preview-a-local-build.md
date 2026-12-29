# 05: Preview a local build

**What to build:** Ask what a local knowledge-base build would cover and receive a read-only, scoped preview with its remaining work and a truthful condition or estimate.

**Blocked by:** 02, 04.

**Status:** ready-for-agent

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
