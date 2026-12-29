# 05: Read text files and standalone subtitle cues

**What to build:** Show ready text from an authorized text or subtitle file with real locations, while invalid encoding or an unread payload yields a reason rather than invented text.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** resolved

**States/boards:** `full`/`none`, `unknown`/`section`/`time`, `format-unsupported`; standalone subtitles have no `transcriptOf`. No screen/state ID or board.

**Inputs:** [Spec D2](../spec.md#L53), [Task format fixtures](../../dsh-learn-roadmap/issues/48-add-materials.md#L169-L173), [format and encoding rules](../../../docs/contracts/creation-materials.md#L2933-L2946), [subtitle cues](../../../docs/contracts/creation-materials.md#L2983-L2991) and [Task 04 evidence](../../dsh-learn-roadmap/issues/04-material-processing-design.md#L162-L165).

**Expected changes:** New `packages/learn/src/host/materials/model/{read-material-text,read-subtitle-cues}.ts`, new `tests/host/materials/{read-material-text,read-subtitle-cues}.test.ts`. Plan: about 11 KB, 4 code inputs, 240–290 changed lines / 4 files. No dependency or lock edit.

## Acceptance criteria

- [ ] Honor BOM, strict UTF-8 and the contracted Windows-1251 fallback; empty or undecodable input is not reported as successfully read. An unknown encoding yields `format-unsupported` and the UTF-8 remedy.
- [ ] SRT/WebVTT omit timing syntax and service blocks from prose, remove repeated rolling-caption lines as specified, and preserve the true start/end time, `recognised: false` and ordered fragments.
- [ ] Supply typed prepared results for both formats under 01's contract; no linking, media analysis or guessing a video's identity here.

**Verification:** Owned synthetic byte/cue fixtures through the existing model seam. The bound-video lifecycle is verified only by 18.

## Comments

- 2026-12-28 — Resolved in G2 at `17594f99`. Both axes reviewed the shared ready-text
  extraction/fragment handoff; no review finding for this ticket. Subtitle linking stays in 18.

Implementer self-check. Both entry points take only confirmed bytes; acquisition, lifecycle and the bound-video path are other tickets. No screen or board applies.

| Rule | Code | Test |
| --- | --- | --- |
| D2, MAT-164: an explicit BOM takes precedence and an invalid marked stream does not fall back | [`decodeMaterialText`](../../../packages/learn/src/host/materials/model/read-material-text.ts) | `uses … BOM without including the mark in the text`; `reports an invalid … sequence after its BOM …` |
| D2, MAT-164 and Task 04 evidence: strict UTF-8 first, then Windows-1251 only when almost all non-ASCII characters are lowercase Russian | [`decodeStrict` and `decodeRussianFallback`](../../../packages/learn/src/host/materials/model/read-material-text.ts) | `reads ready text before and within a section from strict UTF-8 bytes`; `decodes Windows-1251 only when almost all non-ASCII characters are lowercase Russian` |
| MAT-164: unknown encoding yields `format-unsupported` and the UTF-8 remedy | [`unsupportedTextEncoding`](../../../packages/learn/src/host/materials/model/read-material-text.ts) | `reports … as unsupported and offers the UTF-8 remedy`; `does not parse or return any cue when the encoding is unknown` |
| Task 48 format fixtures: no success for empty text, missing cues or invalid cue boundaries | [`readMaterialText`](../../../packages/learn/src/host/materials/model/read-material-text.ts), [`readSubtitleCues`](../../../packages/learn/src/host/materials/model/read-subtitle-cues.ts) | `reports empty ready text as unread`; `returns an unread gap for a missing or invalid cue` |
| D2: headings establish sections, unheaded text has no invented place; use G1 fragment rules without replacement | [`readMaterialText` → `pastedFragments`](../../../packages/learn/src/host/materials/model/read-material-text.ts) | `reads ready text before and within a section from strict UTF-8 bytes`; existing G1 ready-fragment suite |
| MAT-168: cue numbers, timings, WebVTT service blocks and markup do not become prose; drop lines repeated from the prior cue | [`cueBlocks` and `captionLine`](../../../packages/learn/src/host/materials/model/read-subtitle-cues.ts) | `reads SRT cues as ready timed text and omits the repeated rolling line`; `reads WebVTT cue text without the header, service blocks, identifiers or tags` |
| MAT-168 and D2: use actual first-start/last-end seconds and ordered fragments with G1 size rules | [`readCuePlace` and `joinCuePlaces`](../../../packages/learn/src/host/materials/model/read-subtitle-cues.ts), [`fragmentReadyBlocks`](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `reads SRT cues as ready timed text and omits the repeated rolling line`; `keeps cue order and begins another timed fragment when joining would exceed 700 characters`; `does not drop time from nested or earlier cues or turn unknown entities into markup` |
| D2/G1: both results use canonical locators and gaps, with `verbatim`, `recognised: false`, `checkOriginal: false`, and no transcript binding | [`MaterialExtraction` and `ReadyFragment`](../../../packages/learn/src/host/materials/model/ready-fragments.ts), [compatible service type export](../../../packages/learn/src/host/materials/service/material-ports.ts) | exact results in the strict UTF-8 and SRT tests; G1 type checks |
