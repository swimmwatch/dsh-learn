# 10: Search meaning in the published base

**What to build:** Search published local passages by meaning and the remainder by words, returning one authorized, ranked answer with whole passages and places through the existing native search variant.

**Blocked by:** 09.

**Status:** resolved

**Scope:** D1–D3/D6, US-08–US-17/27/28, T1–T4. Covers actual meaning results and the ordinary end-to-end/quality acceptance recipe, not a benchmark-only ticket or stand authority during implementation.

**Screen/state IDs and boards:** None. Chat `meaning`, mixed `foundBy`, `words` fallback, bounded empty/error and course scope. No boards.

## Inputs

- [Spec local tool contract/search/testing](../spec.md#d3-eligible-content-and-search-contract) 58–79, 91–125, 195–202, 227–232; [search wire and modes](../../../docs/contracts/creation-materials.md#learn_material_readsearch) 428–475; [model calls](../../../docs/contracts/creation-materials.md#процесс-модели-поиска) 3229–3254; [query prefilter/grouping](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) 3407–3454; [response provenance](../../../docs/contracts/entities/materials.md#materialtextpage) 1139–1200.
- [Trial](../../../docs/research/knowledge-base-search.md#measured-quality) 47–86; [fixed public inputs and licenses](../../experiments/README.md#vectors) 64–83; [scorer's gold matching](../../experiments/vectors/quality.py#L1-L16) 1–8, 14–15 (baseline/reference, not an actual Learn result); [stand prerequisites](../../../docs/TEST-STAND.md#live-acceptance) 62–78.
- Read accepted ranges of [04's native search](04-search-eligible-read-material-by-words.md) and [09's result binding/portion publisher](09-publish-a-confirmed-local-portion.md). Existing owners are the native registry and addressed material snapshots; no ready semantic dispatcher or separate protected handoff is assumed.

## Expected files

- Edit 04's planned `search-materials.ts` and `tests/integration/material-search.test.ts`, and [course onboarding Markdown](../../../packages/learn/src/host/authoring/agent/course-onboarding.md) for the actual query/fallback recipe. Planned new: `packages/learn/src/host/materials/service/resolve-indexed-hits.ts`, `packages/learn/src/host/materials/model/knowledge-base-view.ts` (the read-only answering-base status shared by search and later projections). Small existing [materials composition](../../../packages/learn/src/host/materials/index.ts) binding if needed. No new public variant, file/endpoint parameter, package or standalone driver. Estimate: 5–6 files, about 270–325 lines.

## Acceptance criteria

- [ ] The agent embeds the query with the query-only instruction and the identity of the answering base. Direct local cosine retrieval groups by fragment and applies the addressed course/base, eligible current versions, kind and confirmed coverage **before** ranking. Follow [D3](../spec.md#d3-eligible-content-and-search-contract): automatic planner by default, exact retry when evidence requires it, and no global score proof from an approximate window. Wrong-basis/foreign or malformed hits never acquire authority through validation or after-filtering.
- [ ] Learn resolves accepted hits from verified saved results, returns each whole passage once, keeps separate equal occurrences and orders meaning before words with stable ties. Names gaps and unindexed read content, uses word search for the read remainder or for all eligible text when the pair is unavailable, and returns no scores/vectors/endpoint data. Keep `nextOffset: null` and the configured native result route; no consent error or alternate external route.
- [ ] Preserve independent owned assertions for the outgoing scope and accepted hit mapping, malformed/stale results, partial and word-only modes, and useful fallback while a usable confirmed subset still exists. Do not let a stub perform the same filters as the product and then assert its own answer.
- [ ] The ordinary T4 path is reproducible with one real Qwen and Qdrant connection through the agent's direct commands and retrieval through Learn. Use the fixed RU and EN sets separately: each denominator is all 1,190 questions for that language, each hit is its independently expected passage in the first five Learn results, and each requires at least 1,071 hits (≥90%). No pasted gold identifiers in live queries, dropped misses, mixed-language average, or scorer of saved trial vectors as acceptance evidence. Verify returned place with the passage. Keep the two cross-language and tables/formulas samples non-gating and record actual ordinary rate, elapsed time, memory/disk and a separately labelled 300-page estimate.
- [ ] For the existing product check, retain the exact candidate, benchmark/scorer revision, pinned corpus and distractors, fixed question list and independent answer mapping, ordered real Learn results and report. The [independent Astra review](../map.md#independent-t4-quality-review) checks the scoring and isolation against those artifacts, including actual edge cases. Record and correct in-scope findings and recheck narrowly with the same reviewer before accepting T4; evidence capture here does not add a separate benchmark run or hold the implementation group for product evidence.

**Smallest check:** focused native search/command-result fixture for actual product selection and provenance; use the approved product-check step for the one real adapter path, quality and measurements. Reuse fixed corpus preparation; collect actual Learn hits, not a vendor-only relevance test or a parallel browser/command runner. If the required live path cannot run, report blocked with the concrete reason, not passed by the substitute.

## Comments

### T4 evidence recipe for the existing product check

For the remaining exact live-native witness only, apply the later
[owner decision](../map.md#accepted-product-evidence) instead of repeating the historical recipe.

1. Use the approved [isolated live path](../../../docs/TEST-STAND.md#live-acceptance) with the exact
   candidate, configured product-check chat model and pinned local Qwen3-Embedding-4B Q4_K_M,
   llama.cpp b13683 and Qdrant 1.21.0. Follow the [shipped ordinary commands](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#search-the-answering-base),
   including one real embedding → acknowledged passage publication → retrieval through Learn.
   With two synthetic course sources, also verify the pre-setup read/search, wait, learner stop from
   the other authorized chat, surviving progress, and explicit resume of the remainder. In the
   second isolated profile decline setup and witness word fallback; do not make a substitute route.
   Keep this short pinned-pair witness distinct from the scored run. For scoring only, the owner
   also permits the [T4 GPU quality route](../spec.md#t4-gpu-quality-route-only): the same exact
   candidate and Qdrant 1.21.0 on the Worker, with real laptop Ollama GPU embeddings behind the
   authenticated Worker loopback QA fixture. Verify it with short synthetic retrieval before replacing the
   running CPU benchmark; preserve that run's evidence and start scoring only in fresh indexes.
   Keep the 12-hour cap, every per-language threshold, and the independent review unchanged.
2. Before retrieval, retain the exact [public inputs and licences](../../experiments/README.md#vectors):
   the pinned `google/xquad` RU/EN questions/contexts and the fixed 2,000 Wikipedia distractors.
   Prepare separate addressed RU and EN course material sets, fixing a manifest from each expected
   passage to its course, material, version, result and place before running queries. Record the
   candidate SHA/tree, corpus and question digests/order, preparation and scoring revision, fixed
   independent mapping, source placements, and the exact run instructions. Use the
   [trial scorer](../../experiments/vectors/quality.py#L5-L8) only as the reference for hit matching,
   not for scoring saved trial vectors as a Learn result.
3. Use only the original question text in the native search request, with limit five and the
   admitted course. Do not send the gold answers, text or IDs, filter corpus using retrieved results,
   replace distractors, substitute an answer, drop misses, hide retries or mix the language scores.
   Retain each actual ordered Learn response and result place, including empties and failures. Count
   one hit only when the independently expected passage and place are in the first five Learn
   results for that course/version. Empty, invalid and wrong-source results are misses; a foreign
   course/version is also an isolation finding. Report both counts over exactly 1,190 questions per
   language: at least 1,071 hits (≥90%) separately for RU→RU and EN→EN.
4. Report RU→EN and EN→RU and representative tables/formulas separately as non-gating samples.
   Measure actual rate, duration, memory and disk on the ordinary path; label the 300-page time
   separately as an extrapolation from that measurement, never a measured book or trial result.
   Keep the exact sanitized outputs, manifests, scorer and report together under the approved
   product evidence path, without credentials or raw vendor vectors.
5. Before accepting T4, run the [independent review](../map.md#independent-t4-quality-review) on
   those retained artifacts with `provider=openai-codex`, `model=gpt-6.3-astra`,
   `reasoning_effort=xhigh`. The reviewer did not build the benchmark or run it. Record the exact
   artifacts, actual model route, independence, scoring and isolation findings on concrete examples
   (including near-cutoff results, misses and cross-course/version), disposition and the same
   reviewer's targeted recheck of all corrected in-scope findings. No extra benchmark run without
   a documented affected gap, no new model calls for review, and no new acceptance stage.

This recipe does not authorize or pass the live product check in the implementation group.

### G9 implementation self-check — 2026-12-30

Candidate `e26e6ab03d34b273d3277d590d06c0d6601ab992`, tree
`a8a83c5fb5813959fda833badf857f384e3c5362`, contains implementation
`0e02fcb276926f2586ac65a0d6b145040e022bd9` and the late-cancellation witness. The exact Task parent
`b8cadaa4c48a2f12f93a770ef6da6bec5928bcae` was merged as already up to date. Status stays unchanged.

| Rule | Owner and smallest evidence |
| --- | --- |
| AC 1 / D2 and D6 / model calls: fixed model/preparation identity, `last`, exact query-only instruction, one full finite embedding | [Native query observer](../../../packages/learn/src/host/materials/tools/native-indexed-search.ts) uses G8's decoder and qualifies the model against the actual answering base. [Mounted native witness](../../../tests/integration/knowledge-base-native-command.test.ts) `meaning search after publication` asserts the literal alias and instruction (the fixed `/1` [reference prefix](../../experiments/vectors/qwen.mjs#L33-L34)), rejects passage-shaped, wrong-port, incomplete and HTTP-refused observations, and obtains a meaning response only after the actual matched native dispatches. [Onboarding controls](../../../tests/integration/course-onboarding-skill.test.ts) retain the pinned launch and pooling. |
| AC 1 / D3 and D6 / published basis and prefilter: current versions/results, optional source/kind, confirmed coverage only, exact cosine with grouped fragment parts before ranking | [Index scope](../../../packages/learn/src/host/materials/service/resolve-indexed-hits.ts) uses the verified G3 snapshot and G8's joined `read` ranges. The native witness compares the exact collected body against independent literals for course/base, version/result, batch, position bounds, kind, exact parameters, `fragmentKey`, group size and vector suppression. The substitute returns the same unfiltered candidate for a wrong request; that request does not gain authority. [Answering-base cases](../../../tests/host/materials/answering-base-search.test.ts) separate an unfinished replacement, a stale result and an unconfirmed range. Existing native search cases preserve ineligible draft/active, other-course, subtitle and gap boundaries. Cosine geometry is the collection created/inspected under G8; the v1.21 [API reference](https://api.qdrant.tech/api-reference/search/query-points-groups.md) verifies request/group fields, not live vendor behavior. |
| AC 1 and 3 / D1–D3 / T1–T3: exact native invocation, frozen result, original opening, Session, turn, workspace and basis; no after-filter promotion | [Materials facade](../../../packages/learn/src/host/materials/index.ts) and [G8 route](../../../packages/learn/src/host/materials/tools/native-local-search.ts) reuse the real dispatcher and its normalized/final result checks, with an opening-local read-only pair matcher. The native witnesses cover equal-text distinctions, wrong request, short/native failure, malformed/foreign provenance and point ID, cancellation, expiry, a sibling conversation, workspace loss followed by return, and unreadable base history. Wrong or short groups fail the whole meaning observation rather than allowing a bad group to displace a valid ranked one. A scope/model mismatch also fails before a command in the focused model/service control. No tool registration, Host-root entry, grant, transport, write or process runner was added. The internal pair matcher is retained for search; no unused 13-facing facade or deletion wiring is shipped here. |
| AC 2 / D3 / result wire and provenance: whole fragments, independent equal occurrences, meaning before words, ties by material ID and position, no score/vector/endpoint or search cursor | [Resolver](../../../packages/learn/src/host/materials/service/resolve-indexed-hits.ts), [rank](../../../packages/learn/src/host/materials/service/search-materials.ts) and [native frame](../../../packages/learn/src/host/materials/tools/material-search.ts). Native `meaning search after publication` returns the complete long passage from its second span, exact saved place/version/result/kind, both equal passages in source order and the unindexed word hit. `stable ties across grouped rank windows` gives the substitute a boundary tie with the earliest occurrence outside the first 50 results and checks the final five. Only previously returned group keys are excluded from the next native rank window. |
| AC 2–3 / D3 and D6 / fallback, status and output limit | The [answering view](../../../packages/learn/src/host/materials/model/knowledge-base-view.ts) keeps durable coverage apart from readiness for this request. Native controls show `building`, `ready`, `outdated`, a usable `failed` base, the unindexed word remainder, and the same words-only route on unavailable observations. Existing typed misses and unread gap/whole-page bounds stay intact. The focused frame test shows a working-data frame fits alongside the canonical page or is withheld without losing useful words when it cannot fit, using the existing native frame bound. A too-large grouped scope/tie window is not truncated or sent on another route. |
| AC 4 and 5 / T4 / trial and product-stage sources | The [T4 evidence recipe](#t4-evidence-recipe-for-the-existing-product-check) retains pinned inputs/places, per-language fixed gates, ordinary integration and observed measurements, separately labelled samples/estimate and the exact independent Astra reviewer/recheck. T4 is not demonstrated by the fixture. The coordinator owns the deferred approved live product step once implementation is eligible. |

The production consumer receives an exact replay of `learn_material_read:search`, not a new native
variant or search continuation: canonical `MaterialTextPage` stays in the first frame; an optional
bounded model-only `localMeaning` frame supplies the exact query/group request data without
port, credential, numeric score or vector. Only the matching native commands can produce a Learn
meaning result. Subsequent tied windows keep the original vector and basis and request only
previously unseen groups; all exposed words/meaning text still comes from verified saved results.

**Focused receipts.** Commands use `PATH=/home/harness/.local/bin:$PATH`. Each suffix below is under
`.local/task-runs/dsh-learn-roadmap-47/g9-10-` in the exclusive ticket worktree, with separate
sanitized `.stdout`, `.stderr`, `.exit`; LCOV is in the corresponding `.report/` directory.
`paths` is the 11 TypeScript paths in the diff from the exact Task parent to `e26e6ab0`.
`tests` is `tests/integration/{material-search,knowledge-base-native-command,knowledge-base-operations,knowledge-base-preview,knowledge-base-start,course-onboarding-skill,material-chat-workflow}.test.ts tests/host/materials/answering-base-search.test.ts`.

| Exact command and scope | Actual outcome and receipt suffix |
| --- | --- |
| `pnpm install --frozen-lockfile` at the Task parent, Node 24.22.3 and pnpm 11.9.0 | `install`: exit 0. |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-native-command.test.ts -t 'meaning search after publication'` | `red`: exit 1, no working handoff at the original parent. `green`: initial native handoff passes. Intermediate `native-first` and `native-expanded` failed on fixture setup (missing material creator, then missing existing-collection check for the second build portion); the corrected cases pass. `race-native` passes the added late cancellation of an older query during a newer preparation. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{index,model/knowledge-base-view,service/{search-materials,resolve-indexed-hits},tools/{native-indexed-search,material-search,native-local-search}}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g9-10-coverage-final.report tests` (expand `tests` as above) | `coverage-final`: **175 passed, 716/716 branches, 952/957 statements, 206/213 functions, 784/786 lines, exit 0**. At the same owner scope `coverage-committed` passed 175 tests but missed the one late-cancellation arm (715/716, exit 1), which the new native witness covers. Earlier `coverage-first` and `coverage-second` were also gate failures on smaller/earlier scope, not passes. No thresholds, timeouts, config or exclusions changed. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec knip` | `types-final`, `lint-final`, `format-final`, `knip-final`. Earlier type/lint failures at `types-first`, `lint-first`, `lint-second` and `lint-third` are retained; they preceded the final native composition and readability fixes. |
| `pnpm exec markdownlint-cli2 packages/learn/src/host/authoring/agent/course-onboarding.md .scratch/dsh-learn-roadmap-47/issues/10-search-meaning-in-the-published-base.md`; messages on `pnpm run lint:commit` stdin; staged `git diff --check` | `markdown-final`, `commit-source`, `commit-race`, `commit-receipt`. No hooks. |

No live model, Bash OS execution, vendor, benchmark, stand or aggregate was run during implementation.
T4 and Astra remain unverified: the sanctioned product-check path, real isolated pair/model and
the retained live Learn outputs are not available in this ticket implementation step. The Task
coordinator owns the integrated review/check and the later authorized product witness.

### Approved internal lease for ticket 13 — 2026-12-30

Dot separately approved the mechanical connection for 13. The checked merge is
`12738861a914d4a21193fe2789b7b3d1773f4c87`, tree `70513ead59a6f842c55bd59dad147064f44d0164`,
with exact stable Task tip `03b719fdef9faabd25c182cc94a423fcf0085a78` and the two-file source change
`d2412422`. This supersedes only the earlier note that no 13-facing facade existed. The status,
search behavior, approvals, public request/result schema and storage generation are unchanged.

| Rule | Owner and evidence |
| --- | --- |
| Reuse the same fresh, completed G8 observation under the original opening, Agent, Session, turn and workspace; never re-probe or invoke a command | [Materials facade](../../../packages/learn/src/host/materials/index.ts) gives both search and the internal lease the same scope resolution and [existing pair matcher](../../../packages/learn/src/host/materials/tools/native-local-search.ts). The targeted mounted search controls keep the accepted pair and refuse stale/workspace/Session observations. The lease exposes only workspace, current predicate and endpoint equality, not the endpoint or header filename itself. |
| Keep the collaborator private to Host and leave deletion authority and live result verification with 13 | [Registry type](../../../packages/learn/src/host/library/tools/register-course-tools.ts) omits `qualifiedLocalStore` alongside `captureLocalCommand`; no registered variant or native hook was changed here. The exact mounted 13 consuming proof belongs to 13 after integration; the targeted checks below do not claim that consumer was mounted in 10. |
| Reuse the existing point derivation for 13's Host composition | [Materials facade](../../../packages/learn/src/host/materials/index.ts) re-exports [the existing mapper](../../../packages/learn/src/host/materials/model/local-portion.ts) unchanged, with its inferred input and result types. This is a Host assembly import, not a package-root or native tool API. No new behavior or dependency is introduced. |

Receipts share the same worktree's `.local/task-runs/dsh-learn-roadmap-47/`, with prefix
`g9-10-lease-` and separate stdout, stderr and exit files. Commands use
`PATH=/home/harness/.local/bin:$PATH`. The two changed binding paths are
`packages/learn/src/host/materials/index.ts` and
`packages/learn/src/host/library/tools/register-course-tools.ts`.

| Checked revision and command | Actual result and receipt suffix |
| --- | --- |
| `12738861a914d4a21193fe2789b7b3d1773f4c87`: `pnpm exec vitest run --project node tests/integration/knowledge-base-native-command.test.ts -t 'route: (one portion\|meaning search after publication\|stable ties across grouped rank windows)$'` (the three names after the colon are regex alternatives) | `native`: 3 passed, 40 out of scope, exit 0. |
| Same merged candidate: `pnpm exec tsc -p tsconfig.json`; `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check`, each over the two paths above | `types`, `lint`, `format`: exit 0. |
| `36794b995710693c5ef7c5470e3bf077766e96de` (only the unchanged mapper re-export added): `pnpm exec tsc -p tsconfig.json`; same lint and format commands for `packages/learn/src/host/materials/index.ts` | `mapper-types`, `mapper-lint`, `mapper-format`: exit 0. |
| `pnpm exec markdownlint-cli2 .scratch/dsh-learn-roadmap-47/issues/10-search-meaning-in-the-published-base.md`; Conventional Commit messages via `pnpm run lint:commit` on stdin; staged `git diff --check` | `markdown`, `commit`, `mapper-commit`, `receipt-commit`. No hooks. |

No live Bash/model/vendor/stand, new coverage measurement or aggregate was run for this mechanical
follow-up. The 716/716 result above applies to the prior checked source. Ticket 13 and the
coordinator own the integrated mounted proof and coverage of the lease's caller.

### G9 review correction — grouped rank and whole-hit cutoff

Source `897c67a6`, on correction baseline `c19719bcab90369536fe7168d4bf743da93fd24e`
and Task base `b8cadaa4c48a2f12f93a770ef6da6bec5928bcae`. This supersedes the claim above that
every short grouped window fails the observation. No ticket status or T4 prerequisite changed.

| Review and acceptance rule | Owner and witness |
| --- | --- |
| AC 1 and 3: grouped exact queries can validly return a short, nonempty window. | The pinned [Qdrant grouping driver](https://raw.githubusercontent.com/qdrant/qdrant/v1.21.0/lib/shard/src/grouping/driver.rs) bounds discovery/fill. [Native acceptance](../../../packages/learn/src/host/materials/tools/native-indexed-search.ts) keeps the original exact prefilter and point/payload verification, excludes only verified group keys, and limits each search to eight windows. The [mounted search witness](../../../tests/integration/knowledge-base-native-command.test.ts) checks successful short continuation, short then empty/over-limit fallback, exhaustion despite progress, unchanged request scope and rejected foreign points. |
| AC 2: resolve ties at the actual whole-hit cutoff, not the requested ordinal. | [Native page owner](../../../packages/learn/src/host/materials/tools/material-search.ts) measures the same final bounded frame and returns the last fitting meaning score only for a filled page. The [focused search witness](../../../tests/host/materials/answering-base-search.test.ts) has one oversized first hit and fifty equal lower-ranked occurrences; it checks the exact returned positions for both five and fifty requested hits. The mounted witness retains distinct equal occurrences, the well-ranked early exit and unindexed words. No output score, vector or continuation cursor. |
| Standards: one owned collection name formula. | [Local portion](../../../packages/learn/src/host/materials/model/local-portion.ts) owns the shared name used by writes and [search](../../../packages/learn/src/host/materials/service/resolve-indexed-hits.ts). Existing mounted witnesses compare the literal collection name. [Onboarding](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#search-the-answering-base) replays only the supplied bounded requests. |

Receipts use `.local/task-runs/dsh-learn-roadmap-47/g9-correct-10*` in the correction worktree.
Commands use `PATH=/home/harness/.local/bin:$PATH`; coverage uses `VITEST_MAX_WORKERS=2`.

| Command and scope | Observed outcome |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/knowledge-base-native-command.test.ts -t 'meaning search after publication'` | `short-red` exit 1, missing continuation; `short-green` exit 0. |
| `pnpm exec vitest run --project node tests/host/materials/answering-base-search.test.ts -t 'fifth fitting'` | `fit-red` exit 1, returned position 10 in place of tied position 5. `fit-green` then passed the targeted search cases. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/materials/{model/{knowledge-base-view,local-portion},service/{search-materials,resolve-indexed-hits},tools/{native-indexed-search,material-search,native-local-search}}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g9-correct-10-committed.report tests/integration/{material-search,knowledge-base-native-command,knowledge-base-operations,knowledge-base-preview,knowledge-base-start,course-onboarding-skill,material-chat-workflow}.test.ts tests/host/materials/answering-base-search.test.ts` | `committed`: exit 0, 177 passed in eight files, 660/660 branches. Including the facade's independent 13 lease branch in earlier search-only measurements failed at 746/748, then 747/748 with an extra 13 witness. The measured behavior scope does not change any configured threshold or exclusion. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check` over the changed TypeScript in `897c67a6`; `pnpm exec knip` | Types and type coverage pass (Host 99.82%, Client 100%), formatting and Knip exit 0. Initial lint reported one function complexity excess; `lint-rerun` after isolating window validation exits 0. |

No live model or vendor, benchmark, stand or aggregate was run. The coordinator owns the integrated
gate and the authorized T4 product witness, followed by its independent review.

### G9 targeted recheck — retain a proved bounded meaning prefix

`2a89b1118d709b91962ecbfe917e7494bd69414a` follows the published-main merge `65f6a9e5`.
AC 2: [the frame owner](../../../packages/learn/src/host/materials/tools/material-search.ts)
measures actual whole-hit placements, including the independent word remainder. At the existing
eight-window cap, [native acceptance](../../../packages/learn/src/host/materials/tools/native-indexed-search.ts)
may keep that shorter meaning prefix only after a complete exact window establishes a frontier
strictly below the last retained meaning hit. An unresolved full cutoff remains unresolved. Empty,
short-unproved, truncated or foreign responses do not establish this frontier. The existing native
frame says lower-ranked groups were not checked; no score, vector or cursor is added.

[The 401-passage witness](../../../tests/host/materials/answering-base-search.test.ts) sends eight
exact scoped windows and checks the whole strict prefix plus the word remainder, versus word
fallback when the frontier ties. `g9-residual-10-red` exits 1 (`words` instead of `meaning`);
`g9-residual-10-green-first` initially exposed an overprecise fixture expectation of 30 hits;
the corrected check asserts the known prefix and independent output bound. `g9-residual-10-coverage`
reruns the eight suites and unchanged owner scope in the earlier committed coverage command:
**179 passed, 675/675 branches, exit 0**. Scoped ESLint, Prettier, commit message and whitespace
checks passed. No aggregate, actual model/store traffic, stand or T4 was run.

### G9 aggregate coverage repair — original snapshot positions

At the coordinator's integrated `e7f457850e72bae7653733603a343277f1b3b0db`, both unmeasured
branches at `material-search-snapshot.ts:130` belonged to an unused storage kind filter. The
[snapshot](../../../packages/learn/src/host/materials/storage/material-search-snapshot.ts) now
accepts only course/material scope and always retains the verified original positions, which
search and the build already required. The public kind is unchanged; meaning applies it in
the exact native prefilter and word matching applies it in the ranking owner.

`53c298dd1056e261dd1faa5faa528520773305c1` changes only that private scope and projection.
The focused [material search witness](../../../tests/integration/material-search.test.ts)
and the native mixed-kind, exact-scope and provenance controls pass without replacing public
expectations. The [shared five-owner coverage receipt](13-clean-only-the-deleted-courses-index.md#g9-aggregate-coverage-repair--native-refusals-and-approved-receipts)
passes 464 tests and 283/283 branches, including the snapshot without the obsolete branches.
No gates, public schemas, live vendor checks or ticket status changed.

- 2026-12-30 — Resolved with G9. Both reviews and the locked aggregate passed; the
  [exact archived candidate activated on the disposable stand](../map.md#group-9-native-activation).
  The separate stand cleanup refusal is retained. The live Qwen/Qdrant benchmark and Astra review
  remain product-check obligations; this no-model activation does not supply their evidence.

### Whole-Task Spec D3/T4 and Standards HTTP names — 2026-12-31

| Rule checked again | Owner and mounted native witness |
| --- | --- |
| AC 1/3; D3/D6, exact coverage and ownership before ranking | [Index scope](../../../packages/learn/src/host/materials/service/resolve-indexed-hits.ts) assigns disjoint exact owned IDs and only their confirmed batch/position clauses to each bounded partition. [Native acceptance](../../../packages/learn/src/host/materials/tools/native-indexed-search.ts) still checks exact sparse/full counts and rejects foreign IDs or payloads at the partition boundary. Named HTTP success/refusal statuses replace literal comparisons. |
| AC 2; D3, whole results and stable ties across partitions | `meaning ranks the full large corpus` starts with **2,002** distinct confirmed points and no material filter. It drives 63 exact read windows, batch counts, one query embedding and 41 exact grouped partitions. Each partition must prove all its known keys; the maximum score of a key across all partitions is its global score. Only then collapse spans/keys and order equal scores by saved place. The fixture checks maxima in either partition, a tie spanning the corpus, and assembled whole saved hits. The old small-stream fitting frontier and incomplete-result fallback remain in their focused tests. |
| AC 4/5; T4 route, bounds and limits of evidence | [Shipped recipe](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#search-the-answering-base) reuses the exact same vector/turn for each supplied `groupBody`; no larger frame, native argument/result limit or external execution. The mounted fixture checks real Learn handoffs at the first and final rank partitions and recognition of every exact intermediate command. This is not the fixed live benchmark, hit-rate evidence, or its independent Astra review. |

Private evidence: `.local/task-runs/dsh-learn-roadmap-47/final-review-fixes/`. `d3-red-confirmed`
fails at the missing bounded embedding handoff with the original rank owners. `correction.md` and
`candidate.meta` identify the observed chain, final candidate, exact focused commands and LCOV.

- 2027-01-01 02:27 MSK — The owner accepted the
  [combined integration evidence](../map.md#accepted-product-evidence), not vendor startup or a
  real-model chat stop/resume pass. Real configured native CPU integration and real Ollama GPU
  scoring are separate evidence. Exact scored `d2c8e29e`: 2,380 attempts and outcomes (2,378
  qualified); RU 1,171/1,190 and EN 1,183/1,190, no outside-scope results. The two invalid RU
  questions were not shortened or retried and count as misses. Independent Astra XHigh accepted
  hit@5. No second scored run and no change to rank, corpus, product rules or thresholds.
