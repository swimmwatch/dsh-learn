# 01: Hand off pasted text as located ready material

**What to build:** Feed the first, paste-only case through the same typed acquisition/extraction, material and question boundaries that the independent tickets use. Show located fragments through the existing typed service seam; do not register an unfinished tool.

**Blocked by:** None (can start after Dot's map review).

**Status:** ready-for-agent

**States/boards:** Chat input `chat-text`; `verbatim`, `recognised: false`, `unknown` before headings. Screen/state IDs and boards: none (MAT-68).

**Inputs:** [Spec D2, D7](../spec.md#L51-L71), stories 2, 4 and 18 (18–20, 34); [fragment rules](../../../docs/contracts/creation-materials.md#L2956-L2965); [request contracts](../../../docs/contracts/tools.md#L320-L337), [add/update](../../../docs/contracts/tools.md#L547-L576) and [gaps](../../../docs/contracts/tools.md#L1015-L1023); [feature/type ownership](../../../docs/ARCHITECTURE.md#L9-L20). Read the existing `SourceLocator` and source models, not unrelated route contracts.

**Expected changes:** `packages/learn/src/host/types.ts`, new `packages/learn/src/host/types/material-contracts.ts`, new `packages/learn/src/host/materials/service/material-ports.ts`, new `packages/learn/src/host/materials/model/ready-fragments.ts`, new `tests/host/materials/ready-fragments.test.ts`. Plan: about 18 KB of input, 5 code inputs, 250–300 changed lines / 5 files.

## Acceptance criteria

- [ ] Pasted text obeys the contracted input shape and limits and yields read-only prepared ready text, not file or link authorization.
- [ ] Fragments keep order, heading boundaries and honest places. Tests use literal expected results for equal paragraphs, 701/2,001 characters, standalone blocks and no heading.
- [ ] The shared handoff names only the values consumed by 02–19 (authorized input/extraction, snapshots/write outcomes, recipient/consent, and shown question facts). Existing types are reused rather than copied. No caller-supplied authorization or a test-only production path is introduced.

**Verification:** Existing typed service/model seam, synthetic strings. Typecheck the shared ports; no standalone runtime or panel.

## Comments

Implementer self-check. Runtime cases exercise `preparePastedText` and the shared fragment model through the typed seams in [ready-fragments.test.ts](../../../tests/host/materials/ready-fragments.test.ts). Other source acquisition, storage, text release, question execution and tool registration are future consumers, not runtime paths in this ticket.

| Rule | Code | Test |
| --- | --- | --- |
| Story 2, add request: only `chat-text` is prepared here; no file, link or caller-provided authorization | [`MaterialSourceInput`](../../../packages/learn/src/host/types.ts), [`AuthorizedMaterialSource` and `preparePastedText`](../../../packages/learn/src/host/materials/service/material-ports.ts) | `rejects pasted material at request.source.kind: unknown-value`; request/acquisition type checks |
| Add request: `text` required, `location` incompatible, `transcriptOf` invalid for a paste | [`preparePastedText`](../../../packages/learn/src/host/materials/service/material-ports.ts) | `rejects pasted material` cases for `request.source.text`, `request.source.location` and `request.transcriptOf` |
| Add request: pasted text 1–200,000 and explicit title 1–200 characters | [`preparePastedText` and `titleIssue`](../../../packages/learn/src/host/materials/service/material-ports.ts) | `rejects pasted material` cases for empty and over-limit text/title; `accepts inclusive character caps without changing the learner text` |
| D2, stories 4 and 18: preserve text as data, report `verbatim`, no recognition or original-check claim, and do not invent a place | [`ReadyFragment` and `fragment`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `prepares chat text verbatim without assigning an invented place`; paste/extraction type checks |
| Fragment rules: section number and heading chain; new heading starts a fragment and is included; before first heading remains `unknown` | [`pastedBlocks` and `fragmentReadyBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `preserves order, distinct repeated paragraphs and nested heading places` |
| Fragment rules: equal same-place paragraphs remain distinct and in order | [`repeatedParagraphs` and `fragmentReadyBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `preserves order, distinct repeated paragraphs and nested heading places` |
| Fragment rules: preserve explicit locations and do not group neighboring paragraphs across them | [`joinedBlock` and `fragmentReadyBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `does not group across locations supplied by a reader` |
| Fragment rules: group complete paragraphs/lists through 700, keep a longer paragraph whole through 2,000, split above that at sentences | [`joinedBlock` and `append`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `groups at 700, keeps 701 and 2,000 whole, and splits 2,001 by sentences`; the nested heading case keeps a list intact |
| Fragment rules: code, display formula and table are standalone and unsplit; a code line does not introduce a place | [`standaloneEnd` and `fragmentReadyBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `leaves pasted code, a display formula and a table as separate whole blocks` |
| Fragment rules: an unfinished code fence does not create sections; formula and table delimiters require actual syntax, not bare punctuation | [`fenceEnd`, `tableEnd` and `standaloneEnd`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `an unfinished fence keeps its remaining lines as code, not headings`; `distinguishes complete display math and tables from ordinary punctuation` |
| Fragment rules: after a sibling heading, only the current heading chain labels the section | [`pastedBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `a sibling section replaces the preceding heading at that depth` |
| D7, add/update/read/gaps requests: type-only declarations use the existing packed Host entry and canonical `SourceLocator`/`SourceRef`; no registered tool | [`LearnMaterial*`, `GapRef` and `MaterialView`](../../../packages/learn/src/host/types.ts) | Request discriminant and pinned result type checks; `pnpm run check:package` |
| D7, snapshots and acknowledged outcomes: unreadable is not an empty snapshot; metadata does not carry stored fragments, and an unknown write has no success value | [`MaterialSnapshot`, `MaterialTextSnapshot` and `MaterialWriteOutcome`](../../../packages/learn/src/host/materials/service/material-ports.ts) | Snapshot, result pin and unknown-write type checks |
| D7, recipient and consent: unknown/local facts cannot assert an external provider; chat evidence is scoped to material processing | [`CurrentMaterialRecipient` and `MaterialConsentEvidence`](../../../packages/learn/src/host/materials/service/material-ports.ts) | Unknown recipient and consent purpose type checks |
| D7, gaps: shown facts exclude source text and no-answer cannot be a choice | [`ShownGapSet` and `GapQuestionOutcome`](../../../packages/learn/src/host/materials/service/material-ports.ts) | Shown gap and native no-answer type checks |
