# 04: Search eligible read material by words

**What to build:** Search from the normal native material tool even when there is no usable semantic index. Return eligible whole read fragments with stable provenance and explain what was not searched.

**Blocked by:** 03.

**Status:** ready-for-agent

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
