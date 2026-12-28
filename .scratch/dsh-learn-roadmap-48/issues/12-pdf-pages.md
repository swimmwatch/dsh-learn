# 12: Read a PDF page by page without recognition

**What to build:** A learner sees usable text and exact unread pages or regions in the same PDF, not an all-file success or improvised recognition.

**Blocked by:** [09](09-static-pages.md) for the single package/lock writer.

**Status:** ready-for-agent

**States/boards:** `page`, text/scan/unknown coverage, `partial`, `no-recognition`, `image-not-analysed`, `file-damaged`. No screen/state ID or board.

**Inputs:** [Spec D2](../spec.md#L53), [PDF contract](../../../docs/contracts/creation-materials.md#L2941-L2954), [fragment locations](../../../docs/contracts/creation-materials.md#L2956-L2965), [Task 04 measurements/limits](../../dsh-learn-roadmap/issues/04-material-processing-design.md#L160-L165), [owned boundary cases](../../dsh-learn-roadmap/issues/48-add-materials.md#L169-L172).

**Expected changes:** `packages/learn/package.json`, `pnpm-lock.yaml`, new `packages/learn/src/host/materials/model/{read-pdf-ready-text,pdf-page-evidence}.ts`, new `tests/host/materials/read-pdf-ready-text.test.ts`. Plan: about 12 KB, 5 code inputs, 280–320 behavior lines / 5–6 files plus mechanical lock entries. No geometry engine or OCR.

## Acceptance criteria

- [ ] Use Task 04's bundled PDF reader pin; preserve real pages and literal text. Apply the contracted 19/20-letter boundary, non-whitespace ratio and image-free short-title exception per page.
- [ ] At least half the page covered by visible raster is a scan even with a layer; do not treat overlap or uncertain coverage as proven text. Represent pictures on text pages as gaps and warn about possible PDF table/formula structure loss.
- [ ] Protected/damaged input does not unlock or look successful; empty/broken, mixed and uncertain pages carry their contracted outcomes with no recognizer or vendor fallback.

**Verification:** One ordinary owned synthetic PDF and independent page-evidence fixtures for the classification boundaries. Reuse Task 04 evidence where it proves library behavior; assert our page and gap projection, not the parser's internal geometry.
