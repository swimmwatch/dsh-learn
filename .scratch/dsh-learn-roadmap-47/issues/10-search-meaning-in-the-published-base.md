# 10: Search meaning in the published base

**What to build:** Search published local passages by meaning and the remainder by words, returning one authorized, ranked answer with whole passages and places through the existing native search variant.

**Blocked by:** 09.

**Status:** ready-for-agent

**Scope:** D1–D3/D6, US-08–US-17/27/28, T1–T4. Covers actual meaning results and the ordinary end-to-end/quality acceptance recipe, not a benchmark-only ticket or stand authority during implementation.

**Screen/state IDs and boards:** None. Chat `meaning`, mixed `foundBy`, `words` fallback, bounded empty/error and course scope. No boards.

## Inputs

- [Spec local tool contract/search/testing](../spec.md#d3-eligible-content-and-search-contract) 58–79, 91–125, 195–202, 227–232; [search wire and modes](../../../docs/contracts/creation-materials.md#learn_material_readsearch) 428–475; [model calls](../../../docs/contracts/creation-materials.md#процесс-модели-поиска) 3229–3254; [query prefilter/grouping](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) 3407–3454; [response provenance](../../../docs/contracts/entities/materials.md#materialtextpage) 1139–1200.
- [Trial](../../../docs/research/knowledge-base-search.md#measured-quality) 47–86; [fixed public inputs and licenses](../../experiments/README.md#vectors) 64–83; [scorer's gold matching](../../experiments/vectors/quality.py#L1-L16) 1–8, 14–15 (baseline/reference, not an actual Learn result); [stand prerequisites](../../../docs/TEST-STAND.md#live-acceptance) 62–78.
- Read accepted ranges of [04's native search](04-search-eligible-read-material-by-words.md) and [09's result binding/portion publisher](09-publish-a-confirmed-local-portion.md). Existing owners are the native registry and addressed material snapshots; no ready semantic dispatcher or separate protected handoff is assumed.

## Expected files

- Edit 04's planned `search-materials.ts` and `tests/integration/material-search.test.ts`, and [course onboarding Markdown](../../../packages/learn/src/host/authoring/agent/course-onboarding.md) for the actual query/fallback recipe. Planned new: `packages/learn/src/host/materials/service/resolve-indexed-hits.ts`, `packages/learn/src/host/materials/model/knowledge-base-view.ts` (the read-only answering-base status shared by search and later projections). Small existing [materials composition](../../../packages/learn/src/host/materials/index.ts) binding if needed. No new public variant, file/endpoint parameter, package or standalone driver. Estimate: 5–6 files, about 270–325 lines.

## Acceptance criteria

- [ ] The agent embeds the query with the query-only instruction and the identity of the answering base, and uses the existing direct local Qdrant query recipe, exact cosine, group by fragment and the addressed course/base, eligible current versions, kind and confirmed coverage **before** ranking. Wrong-basis/foreign or malformed hits never acquire authority through validation or after-filtering.
- [ ] Learn resolves accepted hits from verified saved results, returns each whole passage once, keeps separate equal occurrences and orders meaning before words with stable ties. Names gaps and unindexed read content, uses word search for the read remainder or for all eligible text when the pair is unavailable, and returns no scores/vectors/endpoint data. Keep `nextOffset: null` and the configured native result route; no consent error or alternate external route.
- [ ] Preserve independent owned assertions for the outgoing scope and accepted hit mapping, malformed/stale results, partial and word-only modes, and useful fallback while a usable confirmed subset still exists. Do not let a stub perform the same filters as the product and then assert its own answer.
- [ ] The ordinary T4 path is reproducible with one real Qwen and Qdrant connection through the agent's direct commands and retrieval through Learn. Use the fixed RU and EN sets separately: each denominator is all 1,190 questions for that language, each hit is its independently expected passage in the first five Learn results, and each requires at least 1,071 hits (≥90%). No pasted gold identifiers in live queries, dropped misses, mixed-language average, or scorer of saved trial vectors as acceptance evidence. Verify returned place with the passage. Keep the two cross-language and tables/formulas samples non-gating and record actual ordinary rate, elapsed time, memory/disk and a separately labelled 300-page estimate.
- [ ] For the existing product check, retain the exact candidate, benchmark/scorer revision, pinned corpus and distractors, fixed question list and independent answer mapping, ordered real Learn results and report. The [independent Astra review](../map.md#independent-t4-quality-review) checks the scoring and isolation against those artifacts, including actual edge cases. Record and correct in-scope findings and recheck narrowly with the same reviewer before accepting T4; evidence capture here does not add a separate benchmark run or hold the implementation group for product evidence.

**Smallest check:** focused native search/command-result fixture for actual product selection and provenance; use the approved product-check step for the one real adapter path, quality and measurements. Reuse fixed corpus preparation; collect actual Learn hits, not a vendor-only relevance test or a parallel browser/command runner. If the required live path cannot run, report blocked with the concrete reason, not passed by the substitute.
