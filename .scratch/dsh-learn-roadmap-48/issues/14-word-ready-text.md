# 14: Read ready Word text with bounded Office input

**What to build:** Read DOCX paragraphs and headings from an allowed file; show the tables, formulas and pictures the plugin did not read rather than inventing pages or contacting an external source.

**Blocked by:** [12](12-pdf-pages.md) for the single package/lock writer.

**Status:** ready-for-agent

**States/boards:** `section`/`unknown`, `no-recognition`, `image-not-analysed`, `file-damaged`. No screen/state ID or board.

**Inputs:** [Spec D2](../spec.md#L53), [ready Office rule](../../../docs/contracts/creation-materials.md#L2942-L2954), [fragment/place rule](../../../docs/contracts/creation-materials.md#L2956-L2965), [Task 04 Office evidence](../../dsh-learn-roadmap/issues/04-material-processing-design.md#L162-L165), [required matrix](../../dsh-learn-roadmap/issues/48-add-materials.md#L169-L173).

**Expected changes:** `packages/learn/package.json`, `pnpm-lock.yaml`, new `packages/learn/src/host/materials/model/{office-ready-container,read-docx-ready-text}.ts`, new `tests/host/materials/read-docx-ready-text.test.ts`. Plan: about 10 KB, 5 code inputs, 265–320 behavior lines / 5–6 files plus mechanical lock entries. Own the reusable ZIP/XML boundary here; PPTX is 17.

## Acceptance criteria

- [ ] Use Task 04's chosen `fflate` and `saxes` versions and bound actual expansion, time and memory. No fetching external relationships, DTD/user-defined entities or trust in declared ZIP sizes alone.
- [ ] DOCX headings establish the actual hierarchy and pre-heading text is `unknown`; no invented page numbers. Tables/formulas/images are reported at their locations without presenting their contents as extracted text.
- [ ] Invalid/bounded-out Office input produces a truthful typed unread outcome and does not fall back to another parser/handler. Return the shared result consumable by 19 and expose only the container operations needed by 17.

**Verification:** One owned DOCX, synthetic bounded input and malformed/denied-resource cases at the existing adapter seam. No vendor parser audit.
