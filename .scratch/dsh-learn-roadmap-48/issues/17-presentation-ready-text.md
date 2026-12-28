# 17: Read presentation text and notes in slide order

**What to build:** Show the actual slide text and notes already in a PPTX, and report tables, formulas and images that were not read, without opening linked content.

**Blocked by:** [14](14-word-ready-text.md).

**Status:** ready-for-agent

**States/boards:** Location by slide, `full`/`partial`/`none`, `no-recognition`, `image-not-analysed`, `file-damaged`. No screen/state ID or board.

**Inputs:** [Spec D2](../spec.md#L53), [Office formats and locations](../../../docs/contracts/creation-materials.md#L2942-L2963), [Task 04 fixture observations](../../dsh-learn-roadmap/issues/04-material-processing-design.md#L162-L165), [Task acceptance](../../dsh-learn-roadmap/issues/48-add-materials.md#L161-L167).

**Expected changes:** New `packages/learn/src/host/materials/model/read-pptx-ready-text.ts`, new `tests/host/materials/read-pptx-ready-text.test.ts`. Plan: about 9 KB, 4 code inputs, 220–275 changed lines / 2–3 files. Consume 14's bounded container; no package or lock edits.

## Acceptance criteria

- [ ] Follow presentation relationships for order rather than filenames. Read text and real notes in each actual slide location; missing notes are not invented.
- [ ] Return the right count and separate gaps for tables/formulas and images. Do not hide supported text when another place is unread, and do not recognize image contents.
- [ ] Malformed or unavailable local parts remain explicit; external links and untrusted XML never bypass the shared container protections.

**Verification:** Own a synthetic presentation with nonfilename order, notes, plain/read-unread places and one invalid relationship. Assert the plugin result, not archive vendor behavior.
