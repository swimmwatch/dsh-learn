# 04: Search eligible read material by words

**What to build:** Search from the normal native material tool even when there is no usable semantic index. Return eligible whole read fragments with stable provenance and explain what was not searched.

**Blocked by:** 03.

**Status:** resolved

**Scope:** D1/D3, US-08–US-12/14–17, T1/T2; KB-04/11–14/18/21; MAT-16/50/93/94/129. This introduces the approved `search` variant and its common eligible snapshot; 10 must add meaning search before release.

**Screen/state IDs and boards:** None. Native chat `words`, empty result and typed rejection; base initially absent when no build has been admitted. No boards.

## Inputs

- [Spec D1/D3 and T1/T2](../spec.md#d3-eligible-content-and-search-contract) 58–79, 101–125, 229–230; [search contract](../../../docs/contracts/creation-materials.md#learn_material_readsearch) 428–475; [payload](../../../docs/contracts/entities/materials.md#materialtextpage) 1139–1200; [course KB rules](../../../docs/business-logic/materials.md#база-знаний-курса) 399–415, 430–441.
- [Course/material authority](../../../packages/learn/src/host/materials/storage/material-list-snapshot.ts#L54-L79) 54–79, 98–155 and [confirmed text/transcript read](../../../packages/learn/src/host/materials/storage/material-chat-snapshot.ts#L83-L139) 83–139. Do not reuse the broader explicit historical text scope as search authority.
- [Material schema](../../../packages/learn/src/host/materials/tools/material-tool-requests.ts#L35-L52) 35–52, 66–100; [registry](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L308-L324) 308–324; [composition](../../../packages/learn/src/host/index.ts#L344-L367) 344–367, 668–685; [material handlers](../../../packages/learn/src/host/materials/index.ts#L77) 77–83, 110–127; [existing native chat fixture](../../../tests/integration/material-chat-workflow.test.ts#L158) 158–206, 578–636.

## Expected files

- Planned new: `packages/learn/src/host/materials/service/search-materials.ts`, `packages/learn/src/host/materials/storage/material-search-snapshot.ts`, `tests/integration/material-search.test.ts` (existing temporary-store/native `apply(ctx)` fixture pattern). Edit [material requests](../../../packages/learn/src/host/materials/tools/material-tool-requests.ts), [material composition](../../../packages/learn/src/host/materials/index.ts), [registry](../../../packages/learn/src/host/library/tools/register-course-tools.ts) and [Host wiring](../../../packages/learn/src/host/index.ts) in the existing material branch only. Reuse existing bounded answer/framing utilities rather than a separate response transport.
- Estimate: 7 files, about 300–340 lines including the dedicated test; four existing paths are short wiring changes. Do not implement embedding, Qdrant or a second search-scope owner in this slice.

## Acceptance criteria

- [ ] `learn_material_read:search` accepts the exact approved request (trimmed 1–200 character query, optional material/kind, limit 1–50/default 20), and rejects foreign/unsearchable materials and unreadable content with the contracted errors.
- [ ] Derive one reusable eligible snapshot from confirmed authority before matching: current nonexcluded versions in a draft; current approved/recorded versions in an active course; no proposed, foreign, unread or redundant linked subtitle content. Material/version/result changes cannot turn stale or unmet scope into access.
- [ ] Native `words` returns bounded whole matches, exact places/result/version/kind, deterministic final ties, named gaps and fallback reason, `nextOffset: null`. Empty is normal. No index result is invented and no other endpoint or separate provider gate is called.

**Smallest check:** actual native dispatch against a temporary store using independently seeded scope/matches in two courses, draft and active versions, linked subtitles, gaps, kind filter and unavailable saved content. Keep tests focused on Learn's scope and framing, not lexer rankings from a vendor. 05, 09 and 10 reuse the same eligible basis.

## Comments

- 2026-12-29 — Ticket self-check on code commit `88c37c702820ed52f1710390dd01a0d1d698adad`, base `2daf9866c0ab67d1878d4be2478915f6ab0ed7eb`. Status unchanged pending G3 integrated review/check.

| Rule | Owner | Focused evidence |
| --- | --- | --- |
| AC 1 / D3 / search contract 434–445: only the closed `search` DTO; Unicode edge trimming, 1–200 characters, `verbatim`/`derived`, integer 1–50/default 20; no offset/sort | [Material DTO](../../../packages/learn/src/host/materials/tools/material-tool-requests.ts), [search service](../../../packages/learn/src/host/materials/service/search-materials.ts) | [Native search](../../../tests/integration/material-search.test.ts): `accepts Unicode query boundaries and refuses noncontractual fields and limits` checks omitted, empty, 200/201 astral characters, malformed and out-of-bounds inputs, and safe field names; `returns ranked whole hits within the default, requested and native answer limits` checks default and requested limits. |
| AC 1 / D3 / search contract 460–465: foreign or ineligible `materialId` is `entity-not-found`; damaged saved content is `content-unavailable` with exact version and no partial answer | [Search snapshot](../../../packages/learn/src/host/materials/storage/material-search-snapshot.ts) | Native search: `uses current draft and active authority before matching, not proposed or foreign versions`; `returns typed content-unavailable for altered saved bytes and no partial hits` changes verified bytes without changing their size and checks the public error, not the filesystem implementation. |
| AC 2 / D3 / T2 / US-09–11/14 / MAT-16/93 / KB-04/18/21: one course basis before matching; confirmed current draft candidates and active approved/recorded only; proposed, excluded, foreign, unread and duplicated subtitle text do not enter it | Search snapshot, reusing [course/material authority](../../../packages/learn/src/host/materials/storage/material-list-snapshot.ts) and [pinned content verification](../../../packages/learn/src/host/materials/storage/source-snapshot.ts) | Native search: `uses current draft and active authority before matching, not proposed or foreign versions` changes the acting plan, seeds equal text in a second course, and checks pins, fragment kind and gaps; `suppresses only linked subtitles already carried by confirmed eligible video speech` checks exact linked speech, image only, changed speech, exclusion and explicitly addressed duplicate. |
| AC 2 / D1/D3 / T1 / KB-18: cancellation, deletion, publication and transcript changes cannot turn stale or unmet scope into access | Search snapshot and [material facade](../../../packages/learn/src/host/materials/index.ts) | `releases no search snapshot after late %s` holds the verified file-read boundary with the real temporary-store repository, then changes cancellation, deletion, material exclusion, current version, latest result, transcript settlement or storage availability. Neither a stale snapshot nor a raw repository error is returned. |
| AC 3 / D3 / US-12/14–17 / MAT-50/94/129 / KB-11–14 / `MaterialTextPage`: whole ranked hits, stable ID/position ties, exact provenance, named gaps and fallback, empty success, no vectors/scores/offset/cursor | Search service and [bounded native answer](../../../packages/learn/src/host/library/tools/course-tool-answer.ts) | Native scope and frame tests assert equal paragraphs at distinct positions, processor/place/result/kind, unread-only empty response versus read unindexed sources, ranking, bounded whole hits and no continuation. Native first-call test checks reason, surrounding-text guidance and untrusted-content framing. |
| D1 / T1 / US-08/09/17: same native tool and liveness, no provider evidence, no other endpoint, preserve ordinary/material routing and existing slots | [Material registry branch](../../../packages/learn/src/host/library/tools/register-course-tools.ts) and [Host wiring](../../../packages/learn/src/host/index.ts) | `searches stored words in an admitted chat without a provider label` verifies native admission and sibling isolation through `apply(ctx)`. Targeted [material chat regressions](../../../tests/integration/material-chat-workflow.test.ts) preserve read, material versus ordinary `more`, cancellation and request safety. Diff inspection: no mount, diagnostic/slot wiring, endpoint, provider or index changes. |

Operational decisions: the [approved D1/D3](../spec.md#d3-eligible-content-and-search-contract) and [search contract](../../../docs/contracts/creation-materials.md#learn_material_readsearch) set the scope, limits, fallback and tie rules. Within those rules, words are case-insensitive NFC letter/mark/number tokens ranked by distinct query-word overlap, then ID and original position. An initial unread result contributes only gap metadata; exact subtitle suppression needs both confirmed linkage and all matching time/text cues in verified video speech, following [existing transcript publication](../../../packages/learn/src/host/materials/storage/video-transcript-results.ts#L224-L244). Search narrows a bounded frame by whole hits only; if metadata alone cannot fit it fails safely rather than concealing omissions or opening a cursor. Meaning/index/environment remain outside 04.

File deviations: [shared request paths](../../../packages/learn/src/host/library/tools/course-requests.ts) adds the two material-specific error paths to the existing safety allowlist. [Material chat tests](../../../tests/integration/material-chat-workflow.test.ts) replace the obsolete “search is unknown” assertion with a genuinely unknown variant and move the native mount/dispatch helper to a [shared fixture](../../../tests/integration/fixtures/material-chat.ts), so the new dedicated test does not clone Host setup. The original size estimate did not include that fixture move, independent result-file/plan seeds or the held-read failure matrix.

Focused receipts in this ticket worktree under `.local/task-runs/dsh-learn-roadmap-47/`: each stem has separate `.stdout`, `.stderr`, `.exit`.

| Command and scope | Actual outcome | Receipt stem |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` (Node 24.22.3, pnpm 11.9.0, existing lockfile at the base) | Dependencies installed, exit 0 | `04-install` |
| `pnpm exec vitest run --project node tests/integration/material-search.test.ts` | 13 passed; exit 0 | `04-tests-committed` |
| `pnpm exec vitest run --project node tests/integration/material-chat-workflow.test.ts -t 'rejects nonowned variants\|reads stored text natively\|replays a real material snapshot\|does not release or cache cancelled text'` (the four names joined by regex alternation) | 5 passed, 11 out of scope; exit 0 | `04-tests-committed` |
| `pnpm exec tsc -p tsconfig.json` | No diagnostics; exit 0 | `04-typecheck-committed` |
| `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check`, each passed the 10 TypeScript paths in the code commit | Zero lint diagnostics; all matched files formatted; both exit 0 | `04-lint-committed`, `04-format-check-committed` |

The initial native tracer failed with `isError: true` before implementation (`04-red`, exit 1). The subsequent scope red runs exposed a fixture directory API error, then the duplicate subtitle and checksum fixture mismatches (`04-scope-red`, `04-scope-red-2`, exit 1); the corrected scope run passed (`04-scope-green`, exit 0). The request test found the existing safe `request.sort` path (`04-boundary-first`, exit 1), and the earlier code checks exposed test typing, complexity/JSDoc and guard readability findings (`04-types-first`, exit 2; `04-lint-first`, `04-lint-final`, exit 1). These were corrected and rerun on the code commit above. `git diff --check` passed; aggregate, stand, vendor and model checks were not run in this ticket.

### G3 review corrections — 2026-12-29

Correction code `9fb83a4eacbdee392d27c5e3be9b0537622f04c3`, Task base `7cd33b922a516dafca0d0b250b8ff7b34f6f1358`. The original table still records unchanged obligations. The old note about refusing metadata that is too large is superseded by the bounded successful search reply below. Status remains unchanged pending integrated review.

| Finding and applicable rule | Owner and focused evidence |
| --- | --- |
| 1 — Architecture A1/A3, D1/T1: no wire error or native frame in repository/service | [Search snapshot](../../../packages/learn/src/host/materials/storage/material-search-snapshot.ts) and [word service](../../../packages/learn/src/host/materials/service/search-materials.ts) return typed outcomes and values; the [material tool handler](../../../packages/learn/src/host/materials/tools/material-search.ts) maps them after native liveness. The native invalid-query, damaged-content and missing-entity cases check literal error codes and safe details. [Architecture](../../../docs/ARCHITECTURE.md) records the owners. |
| 2 — AC1/D3/T1, search contract: damaged read result is not an absent material | [Pinned reader](../../../packages/learn/src/host/materials/storage/source-snapshot.ts) and search snapshot: `distinguishes a verified frames-only result from an alleged read result with no saved content` verifies a staged frames-only payload, then introduces a newer result claiming read parts and image IDs without any saved text/content placement. Both broad and addressed searches return `content-unavailable` at the exact version, with no value. The separate altered-byte native case still passes. |
| 3 — AC3/D3/T2/KB-12: full read counts and per-version metadata survive `fragmentKind` | The search snapshot counts decoded read fragments before filtering. The native draft/active scope case checks the full count of three under `derived` and retains a verbatim-only source with its own version and count of one. Returned hits keep original positions. |
| 4 and 6 — AC2/D1/D3/T1/KB-18: pending and uncertain deletion, post-handoff write acknowledgement and cancellation | Search snapshot's synchronous guard is called by the tool handler immediately before ranking and framing. The held-read [search cases](../../../tests/integration/material-search.test.ts) exercise an actual stored pending deletion marker, the real uncertainty fence with the draft row still readable, cancellation, changed result/version/exclusion, transcript settlement and repository failure. A real queue and record writer let the queued exclusion become visible while its native write acknowledgement is held, then report unknown acknowledgement; neither state releases an old match. |
| 5 — shared literals, no persisted schema at the tool boundary | [Shared fragment kind](../../../packages/learn/src/shared/source-reference.ts) supplies one union and options to the [reference type](../../../packages/learn/src/host/types/references.ts), [record decoder](../../../packages/learn/src/host/authoring/storage/source-reference.ts) and [tool's closed request decoder](../../../packages/learn/src/host/materials/tools/material-tool-requests.ts). The [source-record tests](../../../tests/integration/reading/source-records.test.ts) and native search/invalid-input cases exercise both consumers without importing a stored DTO at the tool boundary. |
| 7 — AC3/D3/T2/KB-13: whole ranked hits, including after a nonfitting leader | The [tool handler](../../../packages/learn/src/host/materials/tools/material-search.ts) uses the existing native frame bound. `skips an oversized best hit and returns the next whole hit at limit one` verifies a native pasted fragment, the entire smaller hit, no search cursor and the exact text-read address and result check in the trusted hint. The existing ranked case checks default and requested limits, ties and the bound. |
| 8 — AC3/D3/T2/KB-04/12/14/MAT-129: preserve successful empty search and disclose bounded omissions | `reports bounded named gaps and exact omissions for a wholly unread PDF` in the [native material chat workflow](../../../tests/integration/material-chat-workflow.test.ts) publishes 300 unread pages, checks empty `words`, pinned gap identities, exact omissions, no cursor and the existing follow-up route; adding a read source yields a whole hit and named gaps together. [Shared search contract](../../../docs/contracts/creation-materials.md#learn_material_readsearch) documents the bound; normal gap fields and ordinary and material `more` remain unchanged. |

The queue, its acknowledgement fence and bounded native frame are reused rather than introducing a queue/token, dispatcher, approval or search continuation. D1/T1's existing native admission, course ownership, ordinary/material replay and no-provider-label checks remain in the focused path. The correction does not implement meaning, build or vendor behavior; no state/store generation, gate, config or timeout changed.

Focused receipts are in this worktree under `.local/task-runs/dsh-learn-roadmap-47/`. Each stem has separate `.stdout`, `.stderr`, `.exit`:

| Command and scope | Actual outcome | Receipt stem |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` at the Task base | Locked dependencies installed; exit 0 | `g3-corrections-install` |
| `pnpm exec vitest run --project node tests/integration/material-search.test.ts -t 'skips an oversized'` with the old frame | Returned no fragments instead of the smaller whole hit; exit 1 | `g3-oversized-red` |
| `pnpm exec vitest run --project node tests/integration/material-search.test.ts -t 'withholds old hits'` with the guard deliberately moved back before handoff, then restored | Released the stale fixture hit; exit 1 | `g3-queue-red` |
| `pnpm exec vitest run --project node tests/integration/material-search.test.ts tests/integration/material-chat-workflow.test.ts tests/integration/material-transcript-recovery.test.ts tests/integration/reading/source-records.test.ts tests/host/materials/read-material-page.test.ts tests/host/materials/material-continuation.test.ts` | 108 tests in six files passed; exit 0 | `g3-committed-tests` |
| `pnpm exec tsc -p tsconfig.json` | No diagnostics; exit 0 | `g3-committed-types` |
| `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check`, each with the 12 changed TypeScript paths relative to the Task base | No lint or format issues; both exit 0 | `g3-committed-lint`, `g3-committed-format` |
| `pnpm exec markdownlint-cli2 docs/ARCHITECTURE.md docs/contracts/creation-materials.md` | 0 issues; existing configuration includes 63 files; exit 0 | `g3-contract-markdown` |

The first correction run revealed fixture typing, source ordering expectations, error assertion shape and focused lint diagnostics (`g3-first-tests`, exit 1; `g3-first-types`, exit 2; `g3-first-lint`, exit 123 from `xargs`). They were corrected before the committed run. `git diff --check` passed. Aggregate, stand, product, model and vendor checks were not run in this correction.

### G3 focused coverage follow-up — 2026-12-29

Checked code `78a397492584b0c96b86a83b061074662831ba73` on merged Task tip `0c30f31503fa68c928f79589b9ce13c845152373`. No config, floor, fixture timing or search contract changed. The frame owner now asserts that the final exact hint fits the already-measured reserved frame, rather than treating an impossible overflow of that same page as an ordinary tool outcome. The temporary-store tests exercise the real queue and record fences without an unused mounted Host.

| Rule | Owner and additional evidence |
| --- | --- |
| AC1/D3: count characters, not UTF-16 units; punctuation has no matching words | [Word service](../../../packages/learn/src/host/materials/service/search-materials.ts) and native search validation: a 201-character request within the initial code-unit bound fails, and punctuation alone returns an empty `words` success. |
| AC1–2/D1/D3/T1/KB-18/21: absent or deleting course, retired opening, no current source fallback, exact missing contents, and recheck facts at release | [Search snapshot](../../../packages/learn/src/host/materials/storage/material-search-snapshot.ts) and [search tests](../../../tests/integration/material-search.test.ts): missing, deleting and retired scopes admit no read; unprocessed, unselected, declined and erased versions do not release text or gaps; the held read exercises a newly confirmed gap choice, loss of a pinned file placement and disappearance of the exact result. The altered-byte case also proves unreadable video cannot stand in for a valid independently addressed subtitle. |
| AC3/D3/T2/KB-12/13: bounded whole matches, limit distinct from size omissions, exact counts without a cursor | [Frame handler](../../../packages/learn/src/host/materials/tools/material-search.ts): the native limit-one case verifies both a nonfitting leader and a lower result beyond the requested limit. The bounded metadata case keeps a usable hit and reports one omitted whole source and one omitted indivisible gap; the native wholly unread PDF case keeps named gaps. |

The focused command below selects all 23 [search cases](../../../tests/integration/material-search.test.ts) and only the single oversized-PDF search case in the [native material chat workflow](../../../tests/integration/material-chat-workflow.test.ts). Separate stdout, stderr, exit, and LCOV reports are stored in the worktree's `.local/task-runs/dsh-learn-roadmap-47/`.

```bash
pnpm exec vitest run --project node --coverage \
  --coverage.include 'packages/learn/src/host/materials/{service/search-materials,storage/material-search-snapshot,tools/material-search}.ts' \
  --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g3-coverage-followup-final-report \
  tests/integration/material-search.test.ts tests/integration/material-chat-workflow.test.ts \
  -t '^(searches stored|uses current|suppresses only|accepts Unicode|returns ranked|skips an oversized|omits unprocessed|keeps whole hits|refuses missing, deleting|releases no search|withholds old hits|distinguishes a verified|returns typed content|reports bounded named gaps)'
```

`g3-coverage-followup-final`: 24 passed, 16 out of scope, exit 0. All measured floors pass at 100%: 162/162 branches (service 26/26, snapshot 100/100, tool 36/36), 262/262 statements, 54/54 functions and 214/214 lines. The preliminary `g3-coverage-baseline` search-only coverage passed 17 tests but missed the branch floor (138/164 branches, exit 1); the separate PDF witness passed. The exploratory `g3-coverage-combined-first` selector also matched four ancillary material-chat cases and is superseded, not final evidence (148/164 branches, exit 1). The first follow-up lint caught a missing JSDoc on a fixture helper and was rerun after it was added. No aggregate, stand, product or vendor check was used for this follow-up.

`pnpm exec tsc -p tsconfig.json` (`g3-coverage-followup-final-types`), `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check` over the two TypeScript paths in the follow-up commit (`g3-coverage-followup-final-lint`, `g3-coverage-followup-final-format`) all exit 0. `git diff --check` passed.

- 2026-12-29 — Standards and Spec reviewed G3 from `2daf9866` to `7cd33b92`, excluding the unrelated
  main documentation. The same reviewers checked the corrections on `25a5e39c` and only the follow-up
  changes on `2c9c1518`. Standards closed the transport and invalid-result majors, and the count,
  deletion-test and shared-vocabulary minors. Spec closed the races/response-bound majors and the
  count minor. Both confirmed the focused independent witnesses (24 tests, 162/162 measured branches).
  No open findings. The checked base was refreshed to `ef766324` without overlapping Task paths.
- 2026-12-29 — Decision, open to the owner: if all search metadata cannot fit the unchanged native
  bound, show whole gap/source entries that fit, report exact omission counts, and point to existing
  material reads for full detail. This avoids an erroneous empty-search failure, silent omission,
  and a new cursor without changing stored data or access. Normal-size answers keep all details.
- 2026-12-29 — Resolved with G3. [Activation, review and group check](../map.md#group-3-check-receipts)
  are recorded. The single corrected locked `check` passed on `cf8cdaef`, including full branch
  coverage and the offline stand tests. No meaning search, external processing or G4 work.

- 2027-01-01 02:27 MSK — The owner accepted the
  [combined integration evidence](../map.md#accepted-product-evidence). The first real chat found
  the expected passages by words, and controlled native tests prove fallback and scope. The
  physically separate profile returned `forbidden` before login; no live refusal or search there
  is claimed. No word-search rule changed.
