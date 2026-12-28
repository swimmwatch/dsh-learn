# 01: Hand off pasted text as located ready material

**What to build:** Feed the first, paste-only case through the same typed acquisition/extraction, material and question boundaries that the independent tickets use. Show located fragments through the existing typed service seam; do not register an unfinished tool.

**Blocked by:** None (can start after Dot's map review).

**Status:** resolved

**States/boards:** Chat input `chat-text`; `verbatim`, `recognised: false`, `unknown` before headings. Screen/state IDs and boards: none (MAT-68).

**Inputs:** [Spec D2, D7](../spec.md#L51-L71), stories 2, 4 and 18 (18–20, 34); [fragment rules](../../../docs/contracts/creation-materials.md#L2956-L2965); [request contracts](../../../docs/contracts/tools.md#L320-L337), [add/update](../../../docs/contracts/tools.md#L547-L576) and [gaps](../../../docs/contracts/tools.md#L1015-L1023); [feature/type ownership](../../../docs/ARCHITECTURE.md#L9-L20). Read the existing `SourceLocator` and source models, not unrelated route contracts.

**Expected changes:** `packages/learn/src/host/types.ts`, new `packages/learn/src/host/types/material-contracts.ts`, new `packages/learn/src/host/materials/service/material-ports.ts`, new `packages/learn/src/host/materials/model/ready-fragments.ts`, new `tests/host/materials/ready-fragments.test.ts`. Plan: about 18 KB of input, 5 code inputs, 250–300 changed lines / 5 files.

## Acceptance criteria

- [x] Pasted text obeys the contracted input shape and limits and yields read-only prepared ready text, not file or link authorization.
- [x] Fragments keep order, heading boundaries and honest places. Tests use literal expected results for equal paragraphs, 701/2,001 characters, standalone blocks and no heading.
- [x] The shared handoff names only the values consumed by 02–19 (authorized input/extraction, snapshots/write outcomes, recipient/consent, and shown question facts). Existing types are reused rather than copied. No caller-supplied authorization or a test-only production path is introduced.

**Verification:** Existing typed service/model seam, synthetic strings. Typecheck the shared ports; no standalone runtime or panel.

## Comments

Implementer self-check. Runtime cases exercise `preparePastedText` and the shared fragment model through the typed seams in [ready-fragments.test.ts](../../../tests/host/materials/ready-fragments.test.ts). Other source acquisition, storage, text release, question execution and tool registration are future consumers, not runtime paths in this ticket.

| Rule | Code | Test |
| --- | --- | --- |
| Story 2, add request: only `chat-text` is prepared here; no file, link or caller-provided authorization | [`MaterialSourceInput`](../../../packages/learn/src/host/types/material-contracts.ts), [`AuthorizedMaterialSource` and `preparePastedText`](../../../packages/learn/src/host/materials/service/material-ports.ts) | `rejects pasted material at request.source.kind: unknown-value`; request/acquisition type checks |
| Add request: `text` required, `location` incompatible, `transcriptOf` invalid for a paste | [`preparePastedText`](../../../packages/learn/src/host/materials/service/material-ports.ts) | `rejects pasted material` cases for `request.source.text`, `request.source.location` and `request.transcriptOf` |
| Add request: pasted text 1–200,000 and explicit title 1–200 characters | [`preparePastedText` and `titleIssue`](../../../packages/learn/src/host/materials/service/material-ports.ts) | `rejects pasted material` cases for empty and over-limit text/title; `accepts inclusive character caps without changing the learner text` |
| D2, stories 4 and 18: preserve text as data, report `verbatim`, no recognition or original-check claim, and do not invent a place | [`ReadyFragment` and `fragment`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `prepares chat text verbatim without assigning an invented place`; paste/extraction type checks |
| Fragment rules: section number and heading chain; new heading starts a fragment and is included; before first heading remains `unknown` | [`pastedBlocks` and `fragmentReadyBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `preserves order, distinct repeated paragraphs and nested heading places` |
| Fragment rules: equal same-place paragraphs remain distinct and in order | [`repeatedParagraphs` and `fragmentReadyBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `preserves order, distinct repeated paragraphs and nested heading places` |
| Fragment rules: CRLF separates paragraphs just as LF does; the prepared source retains the original pasted text | [`pastedBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) and [`preparePastedText`](../../../packages/learn/src/host/materials/service/material-ports.ts) | `keeps repeated CRLF paragraphs separate without changing the prepared source` |
| Fragment rules: preserve explicit locations and do not group neighboring paragraphs across them | [`joinedBlock` and `fragmentReadyBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `does not group across locations supplied by a reader` |
| Fragment rules: group complete paragraphs/lists through 700, keep a longer paragraph whole through 2,000, split above that at sentences | [`joinedBlock` and `append`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `groups at 700, keeps 701 and 2,000 whole, and splits 2,001 by sentences`; the nested heading case keeps a list intact |
| Fragment rules: code, display formula and table are standalone and unsplit; a code line does not introduce a place | [`standaloneEnd` and `fragmentReadyBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `leaves pasted code, a display formula and a table as separate whole blocks` |
| Fragment rules: an unfinished code fence does not create sections; formula and table delimiters require actual syntax, not bare punctuation | [`fenceEnd`, `tableEnd` and `standaloneEnd`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `an unfinished fence keeps its remaining lines as code, not headings`; `distinguishes complete display math and tables from ordinary punctuation` |
| Fragment rules: only a matching header/separator pair starts a table; a following heading with a pipe still starts its own section | [`tableEnd` and `pastedBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `requires matching table columns and preserves headings containing pipes` |
| Fragment rules: a code fence or display formula with a pipe ends the preceding table and stays whole; a heading inside the fence is not a section | [`tableEnd` and `fenceOrFormulaEnd`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `a following code fence with a pipe stays outside the table`; `a following display formula with a pipe stays outside the table` |
| Fragment rules: after a sibling heading, only the current heading chain labels the section | [`pastedBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `a sibling section replaces the preceding heading at that depth` |
| [SourceLocator](../../../docs/contracts/entities/common.md#L1121): labels identify actual places uniquely within a result, even when heading chains collide | [`sectionLocator`](../../../packages/learn/src/host/materials/model/ready-fragments.ts), [`processedContent`](../../../packages/learn/src/host/materials/storage/source-records.ts) | `colliding heading chains keep their locations in stored content` |
| D7, add/update/read/gaps requests and Architecture: the packed Host entry explicitly re-exports split declarations using canonical `CourseId`, `SourceLocator` and `SourceRef`; no registered tool | [Public Host type entry](../../../packages/learn/src/host/types.ts), [material declarations](../../../packages/learn/src/host/types/material-contracts.ts), [package allowlist](../../../packages/learn/package.json) | Request discriminant and pinned result type checks; `the archive has usable library exports, keeps SQLite private and excludes the sample`; `pnpm run check:package` |
| D7, snapshots and acknowledged outcomes: unreadable is not an empty snapshot; metadata does not carry stored fragments, and an unknown write has no success value | [`MaterialSnapshot`, `MaterialTextSnapshot` and `MaterialWriteOutcome`](../../../packages/learn/src/host/materials/service/material-ports.ts) | Snapshot, result pin and unknown-write type checks |
| D2/D7: extraction is ready-only; reading existing results also allows `derived`, `recognised: true` and `checkOriginal: true` | [`MaterialExtraction` and `MaterialTextSnapshot`](../../../packages/learn/src/host/materials/service/material-ports.ts), [stored fragment shape](../../../packages/learn/src/host/materials/storage/source-records.ts) | `DerivedCheckedFragment` assignability to the snapshot and exact extraction flag type checks |
| D7, recipient and consent: unknown/local facts cannot assert an external provider; chat evidence is scoped to material processing | [`CurrentMaterialRecipient` and `MaterialConsentEvidence`](../../../packages/learn/src/host/materials/service/material-ports.ts) | Unknown recipient and consent purpose type checks |
| D7, gaps: shown facts exclude source text and no-answer cannot be a choice | [`ShownGapSet` and `GapQuestionOutcome`](../../../packages/learn/src/host/materials/service/material-ports.ts) | Shown gap and native no-answer type checks |
| D7, gaps: public views and persisted records use the same closed reason vocabulary | [Material gap reasons](../../../packages/learn/src/shared/material-gap-reasons.ts), [`MaterialGapView`](../../../packages/learn/src/host/types/material-contracts.ts), [gap record](../../../packages/learn/src/host/materials/storage/source-records.ts) | `the archive has usable library exports, keeps SQLite private and excludes the sample`; `retains the exact keyed result with null content and one gap`; `rejects a keyed processing result with an unknown gap reason` |

- 2026-12-28 — Group 1 resolved. Dot read and approved the plan at `b7c1b85f` and
  specification at `3940dfd1`. Implementation was fast-forwarded with no registry,
  plugin mount, dependency or storage generation change. Pasted input now hands off
  located ready-text fragments and the typed boundaries used by the next groups.
  The archive change is limited to the exact declaration files needed by the type entry.

  One full review (`b7c1b85f...a9cf0f75`): Standards 2 major and 2 minor; Spec 3 major
  and 1 minor, with overlapping findings. The original reviewers closed their findings
  on `768f3690` and the focused correction `ce811d6b`: distinct location labels, CRLF,
  table/explicit block boundaries, preservation of stored-fragment flags, declaration
  ownership and one gap-reason vocabulary. No open findings. No G2 work started.

  The initial `pnpm run check` exited 1 at the 100% branch threshold (99.88% observed);
  coverage tests fixed it. Final `pnpm run check` on `ce811d6b` exited 0:
  2,584 passed, 3 existing native opt-ins skipped, 135 offline stand tests passed.
  Focused ready-fragment tests: 22 passed. `pnpm run check:package` passed on `768f3690`;
  the last fix's packed inputs were compared and unchanged. No repeated identical
  full check after fast-forward, CI run, browser, live model or stand startup.
  Receipts are kept under `.local/task-runs/dsh-learn-roadmap-48/`.
