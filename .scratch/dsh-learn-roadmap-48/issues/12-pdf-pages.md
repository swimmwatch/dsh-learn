# 12: Read a PDF page by page without recognition

**What to build:** A learner sees usable text and exact unread pages or regions in the same PDF, not an all-file success or improvised recognition.

**Blocked by:** [09](09-static-pages.md) for the single package/lock writer.

**Status:** resolved

**States/boards:** `page`, text/scan/unknown coverage, `partial`, `no-recognition`, `image-not-analysed`, `file-damaged`. No screen/state ID or board.

**Inputs:** [Spec D2](../spec.md#L53), [PDF contract](../../../docs/contracts/creation-materials.md#L2941-L2954), [fragment locations](../../../docs/contracts/creation-materials.md#L2956-L2965), [Task 04 measurements/limits](../../dsh-learn-roadmap/issues/04-material-processing-design.md#L160-L165), [owned boundary cases](../../dsh-learn-roadmap/issues/48-add-materials.md#L169-L172).

**Expected changes:** `packages/learn/package.json`, `pnpm-lock.yaml`, new `packages/learn/src/host/materials/model/{read-pdf-ready-text,pdf-page-evidence}.ts`, new `tests/host/materials/read-pdf-ready-text.test.ts`. Plan: about 12 KB, 5 code inputs, 280–320 behavior lines / 5–6 files plus mechanical lock entries. No geometry engine or OCR.

## Acceptance criteria

- [ ] Use Task 04's bundled PDF reader pin; preserve real pages and literal text. Apply the contracted 19/20-letter boundary, non-whitespace ratio and image-free short-title exception per page.
- [ ] At least half the page covered by visible raster is a scan even with a layer; do not treat overlap or uncertain coverage as proven text. Represent pictures on text pages as gaps and warn about possible PDF table/formula structure loss.
- [ ] Protected/damaged input does not unlock or look successful; empty/broken, mixed and uncertain pages carry their contracted outcomes with no recognizer or vendor fallback.

**Verification:** One ordinary owned synthetic PDF and independent page-evidence fixtures for the classification boundaries. Reuse Task 04 evidence where it proves library behavior; assert our page and gap projection, not the parser's internal geometry.

## Comments

- 2026-12-28 — Resolved in G3: ticket head `8ce8c5d2`, then `185c84e7` and `d1d98c67`.
  Same reviewers closed the distinction between no image and a fully clipped raster,
  and conservative treatment of later paint that can obscure it. The PDF reader pins
  `unpdf@3.1.0` and uses its bundled PDF.js `6.5.438/0a4153349`; no canvas, OCR or extra
  runtime installation. Required package activation passed HTTP 401; see the Task record
  for the separate stop result. The ready-text warning/count handoff remains for 19.

### Implementer rule check

| Rule | Code | Test or evidence |
| --- | --- | --- |
| Task 04 / PDF contract: bundled `unpdf` 3.1.0, PDF.js 6.5.438, no canvas or external PDF.js, one local document from authorized bytes | Package manifest and lock, `openPdf` in `read-pdf-ready-text.ts` | Installed public export, build and optional peers checked against the one-package lock delta; `keeps literal text, page places, and unread parts from our ordinary mixed PDF` |
| D2 / PDF contract: retain literal text and measured page count; decide each page independently | `readPage`, `projectPage`, `readPdfReadyText` | `keeps literal text, page places, and unread parts from our ordinary mixed PDF` |
| D2 / Task 48 tests: classify 19 vs 20 Unicode letters/digits, half the non-whitespace characters, and the image-free one-letter title | `hasReadyLayer` | `requires 20 Unicode letters or numbers and half the marks with an image, but keeps a short title` |
| PDF contract / Task 04: use raster dimensions and exact simple placements inside the visible page and clips; overlap counts once | `visibleRasterPlacements`, `rasterCoverage` in `pdf-page-evidence.ts` | Ordinary PDF uses a rectangular clip on a full-size raster; `uses the union inside the visible page and refuses unavailable coverage` covers crop and overlap independently |
| D2: half or more is a scan despite the layer; uncertain geometry must not establish a text page | `hasReadyLayer`, `mapBox`, `visibleRasterPlacements` | `uses the union inside the visible page and refuses unavailable coverage`; the ordinary PDF includes an oblique raster plus a long layer |
| PDF contract: accept only proven placement geometry and visibility, not arbitrary bounds or transparency; over-budget rectangle evidence is unknown | `rectangularPath`, `opaque`, `visibleRasterPlacements`, `rasterCoverage` | Synthetic operator evidence covers exact quarter turns/forms/repeats, unavailable masks/resources, malformed clipping/placement evidence, alpha and the placement budget; no additional real-parser cases |
| D2 / fragment locations: use canonical fragments/gaps, 1-based page places, whole same-place paragraphs, `recognised: false`, `checkOriginal: false` | `pageLocator`, `projectPage`, G1 `fragmentReadyBlocks` | Ordinary PDF asserts exact verbatim projection, image and scan gaps; `keeps a damaged page separate from a blank page and continues reading subsequent pages` |
| PDF contract: picture on a text page is `image-not-analysed`; warn that table/formula structure may be lost, without inventing their locations | `projectPage`, `STRUCTURE_WARNING` | Ordinary PDF checks the gap and warning; no table/formula gap is returned |
| Task 04 / D2: no password supplied, no fallback recognizer, rejected documents unread; strict page failures are not empty and do not erase other pages | `openPdf`, `projectPage`, `readPdfReadyText` | `does not retry or report a document on %s`; `keeps a damaged page separate from a blank page and continues reading subsequent pages`; Task 04 retained evidence distinguishes parser recovery from integrity validation |

Ticket 19 handoff: `readPdfReadyText(bytes)` returns canonical `fragments` and `gaps`, `pageCount: number | null` (known document volume, or `null` on failed open), and `warning: string | null` (show it when non-null with the ready-text result). Completeness follows the canonical fragments/gaps; no new persisted field or registry is introduced here. No board applies.

### G3 review corrections

| Rule | Code | Test |
| --- | --- | --- |
| D2 / PDF §2948: zero visible coverage does not prove that the page has no images. | `visibleRasterPlacements` tracks presence separately; `hasReadyLayer` grants the one-letter exception only without images. | `keeps the short-title exception only when there is no raster placement`: image-free and fully clipped pages have the same title and zero visible coverage but different outcomes. |
| PDF §2952: a later fill or stroke can obscure an already placed raster. | `canCoverRaster` conservatively makes coverage unknown when overlap may occur; no exact paint geometry or recognition was added. | `does not prove a scan if a later path %s can cover the raster`: the same synthetic fill or stroke before the raster still proves full coverage. |

Exact paint subtraction is intentionally not attempted. The PDF contract permits unknown coverage
when this reader cannot prove visibility; a later potential occlusion therefore cannot imply a scan
or a text page. Both correction cases failed on the previous evidence walker.
