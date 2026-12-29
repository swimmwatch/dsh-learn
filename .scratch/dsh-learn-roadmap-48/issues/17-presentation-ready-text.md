# 17: Read presentation text and notes in slide order

**What to build:** Show the actual slide text and notes already in a PPTX, and report tables, formulas and images that were not read, without opening linked content.

**Blocked by:** [14](14-word-ready-text.md).

**Status:** resolved

**States/boards:** Location by slide, `full`/`partial`/`none`, `no-recognition`, `image-not-analysed`, `file-damaged`. No screen/state ID or board.

**Inputs:** [Spec D2](../spec.md#L53), [Office formats and locations](../../../docs/contracts/creation-materials.md#L2942-L2963), [Task 04 fixture observations](../../dsh-learn-roadmap/issues/04-material-processing-design.md#L162-L165), [Task acceptance](../../dsh-learn-roadmap/issues/48-add-materials.md#L161-L167).

**Expected changes:** New `packages/learn/src/host/materials/model/read-pptx-ready-text.ts`, new `tests/host/materials/read-pptx-ready-text.test.ts`. Plan: about 9 KB, 4 code inputs, 220–275 changed lines / 2–3 files. Consume 14's bounded container; no package or lock edits.

## Acceptance criteria

- [ ] Follow presentation relationships for order rather than filenames. Read text and real notes in each actual slide location; missing notes are not invented.
- [ ] Return the right count and separate gaps for tables/formulas and images. Do not hide supported text when another place is unread, and do not recognize image contents.
- [ ] Malformed or unavailable local parts remain explicit; external links and untrusted XML never bypass the shared container protections.

**Verification:** Own a synthetic presentation with nonfilename order, notes, plain/read-unread places and one invalid relationship. Assert the plugin result, not archive vendor behavior.

## Comments

- 2026-12-28 — Resolved in G5. Both reviewers closed ambiguous local relationship
  identification: verified slide text remains available when notes cannot be
  proved. The Standards minor about separate DOCX/PPTX output-budget calculations
  is retained; both readers independently apply their ceilings and share the
  bounded Office container. No dependency or mounting change. Final locked group
  check and archive verification passed; native tool composition remains in 19.

Implementation self-check (DSL-48 G5). The approved seam is the authorized bytes passed to `readPptxReadyText`; the [owned PPTX cases](../../../tests/host/materials/read-pptx-ready-text.test.ts) exercise the real bounded ZIP/XML path and compare independent result literals. No new dependency, shared Office edit, alternate extractor, storage or Host registration. Storage classifies `full`/`partial`/`none` from the existing result and gap counts; native composition and Task-level acceptance remain with 19 and the coordinator.

| Rule | Owner on failure | Focused evidence |
| --- | --- | --- |
| D2 / Office §2942–2954: require the actual local presentation package before reading. Use 14's bounded Office reader; no other parser or external relationships. | [Presentation admission](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L80-L125), [unchanged container](../../../packages/learn/src/host/materials/model/office-ready-container.ts#L237-L275). | [Identity matrix](../../../tests/host/materials/read-pptx-ready-text.test.ts#L197) covers wrong, missing, ambiguous or external metadata; [absent conventional main](../../../tests/host/materials/read-pptx-ready-text.test.ts#L415) proves orphan slides cannot supply the count. The ordinary deck uses the existing `fflate`/`saxes` container, not a substitute. |
| Office §2943/2953 / Task 04 fixture: count and order actual presentation slots by relationships rather than filename or catalog order; read real notes, not notes numbered like the slide, templates or slide-number placeholders. | [Slot ordering and notes selection](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L127-L171), [shape reading](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L207-L325). | [Ordinary fixture](../../../tests/host/materials/read-pptx-ready-text.test.ts#L84) reverses filename/link order, addresses a different notes member relatively, omits notes on another slide, and checks exact ordered text and the count. |
| D2 / fragment §2956–2965: use the real `page` (slide) location, keep `verbatim`, `recognised: false`, `checkOriginal: false`, use shared paragraph grouping and start at an explicit slide title. | [Slide locator](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L54-L59), [projection](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L201-L325), [shared fragmenter](../../../packages/learn/src/host/materials/model/ready-fragments.ts#L92-L139). | [Exact fixture](../../../tests/host/materials/read-pptx-ready-text.test.ts#L84) checks same-slide grouping and boundaries, real title, notes, numbers and flags. [Grouped-shape case](../../../tests/host/materials/read-pptx-ready-text.test.ts#L431) verifies title continuation and cached field text; unchanged shared tests cover exact 700/2,000 limits and repeated paragraphs. |
| D2 / Office §2942–2954: emit separate `no-recognition` (table and OMML) and `image-not-analysed` gaps at their slide; do not extract object data or count the formula preview as another object. | [Object admission](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L173), [shape projection](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L216-L325). | [Exact mixed fixture](../../../tests/host/materials/read-pptx-ready-text.test.ts#L84) checks three literal gaps/remedies, no object sentinel text, no duplicate fallback image, and supported text before, around and after the gaps. [Blank/image-only cases](../../../tests/host/materials/read-pptx-ready-text.test.ts#L369) distinguish no slides, blank slides and unread image-only slides. |
| D2 / Task 48 acceptance 163–167: malformed/unavailable local parts and unsafe XML stay explicit; a damaged slide or notes part must not hide verified neighboring text. Never follow external targets or treat unknown as read. | [Local target validation](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L61-L96), [atomic per-part result and recovery](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L289-L388). | [Mixed failure](../../../tests/host/materials/read-pptx-ready-text.test.ts#L129), [unresolved slots](../../../tests/host/materials/read-pptx-ready-text.test.ts#L259), and [notes matrix](../../../tests/host/materials/read-pptx-ready-text.test.ts#L326) assert exact slide gaps, surviving fragments, and DTD refusal without discarding the slide. Other Task acceptance actions do not belong to this reader. |
| D2 / Office §2953 / G4 output guard: local Office input and time limits stay shared; charge actual emitted fragments and gaps before retention, including sentence splits. A package-wide refusal returns no truncated readable result. | [Unchanged input/time boundary](../../../packages/learn/src/host/materials/model/office-ready-container.ts#L6-L24), [PPTX projection budget](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L45-L53), [pre-append projection and refusal](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L299-L411). | [Sentence amplification](../../../tests/host/materials/read-pptx-ready-text.test.ts#L180) and [paragraph bound](../../../tests/host/materials/read-pptx-ready-text.test.ts#L402) both return only the typed bound gap. The unchanged Word/container suite covers the selected XML and archive limits. |

Handoff for 19: call `readPptxReadyText(authorizedBytes)` synchronously for PPTX. It returns `MaterialExtraction` plus `pageCount: number | null` (count of verified list slots; `null` when the deck list cannot be established). `SourceLocator.kind` is `page`, with a one-based `Слайд N` label and equal `start`/`end`. Preserve typed gaps, do not infer recognition from text, and do not retry an unread result with another handler. This transitional reader does not claim Strict OOXML, arbitrary package naming, full markup-compatibility resolution, or layout/master content. The two code paths exceed the initial size estimate because of explicit package/part validation, bounded projection, and independent focused failure and boundary witnesses.

Focused checks ran on code/test commit `01910e259f04171083a86bea90e8c7c0c5a4d5a2`, with the current local Task tip and locked input base `8552f8a4df86341a8a2f9e805ba25fca11d09fef` already merged. Node `v24.22.3`, pnpm `11.9.0`. In this worktree `.local/task-runs/dsh-learn-roadmap-48/17-*` contains separate `.command`, `.sha`, `.stdout`, `.stderr`, and `.exit` receipt files.

| Receipt | Exact scope | Actual result |
| --- | --- | --- |
| `17-install` | `pnpm install --frozen-lockfile --offline` from the unchanged lock. | Exit 0. |
| `17-final-tests` | `pnpm exec vitest run --project node tests/host/materials/{read-pptx-ready-text,read-docx-ready-text,ready-fragments}.test.ts`. | 107 passed: 24 PPTX, 61 Word/container, 22 shared fragments; exit 0. |
| `17-final-coverage` | `pnpm exec vitest run --project node tests/host/materials/read-pptx-ready-text.test.ts --coverage`; only `packages/learn/src/host/materials/model/read-pptx-ready-text.ts` included, text and JSON in `17-final-coverage-report/`. | 24 passed; statements, branches, functions and lines all 100%; exit 0. No floor change. |
| `17-final-lint`, `17-final-format` | `pnpm exec eslint <adapter> <test> --max-warnings 0`; `pnpm exec prettier --check <adapter> <test>`. | Both exit 0. |
| `17-final-types` | `pnpm run typecheck`. | Host 99.80%, Client 100.00%, exit 0. |
| `17-final-build` | esbuild single-entry bundle of the adapter: external packages, Node 24, ESM, ignored output `17-ready-powerpoint.mjs` (expanded command in the receipt). | Exit 0. No activation or Host code generation. |
| `17-final-diff` | `git diff --check refs/heads/task-dsh-learn-roadmap-48 HEAD`. | Exit 0. |

Earlier `17-red` failed because the adapter was absent, and `17-red-local` failed because a bad slot then suppressed later verified text; their reruns passed. Coverage diagnostics `17-coverage-first` and `17-coverage-second` exited 1 at 84.54% and 96.91% branches respectively while selected tests passed. `17-lint-first`, `17-lint-second`, and `17-lint-third` failed on implementation lint and were corrected; the final focused lint passed. Context7 returned a quota error for the build lookup; the existing Word receipt and Host build settings supplied the checked local command. No aggregate, archive, stand, browser or model check ran; the coordinator owns the aggregate after review and 19 owns the consuming Host seam.

### G5 review correction

| Rule | Owner on failure | Focused evidence |
| --- | --- | --- |
| D2 / Office §2953: the conventional root relationship must have one valid XML relationship ID, unique among **all** types in its source part. Missing, malformed or shared IDs cannot prove the deck count. | [ID and relationship admission](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L108-L182). | [Package relationship cases](../../../tests/host/materials/read-pptx-ready-text.test.ts#L240-L269) preserve the literal unread package state and reject otherwise readable slide text. |
| D2 / acceptance 17: a notes relationship ID must be unique across the slide's relationships. A locally unproved notes part does not hide the slide. | [Slide-local notes recovery](../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts#L410-L435). | [Notes cases](../../../tests/host/materials/read-pptx-ready-text.test.ts#L347-L391) keep the independently expected `Совет.` and one located notes gap for missing, malformed or shared IDs; [ordinary deck](../../../tests/host/materials/read-pptx-ready-text.test.ts#L84-L125) admits a Unicode relationship ID without changing the note, slide or object output. |

Standards minor: retained the per-extractor output charging. Word charges its section/headings and streamed gap projection; PPTX charges located slide/notes records before committing each part. Only the arithmetic is currently equal. Shared Office admission, byte and deadline checks remain in the existing bounded container; no cross-extractor budget API or G4 code change was added for this correction.

Checked code `1dade61225da8d0d8151f319d98fe4ace8d393f4`, Task base `4f23495e5e220421445af40abe5ead9afe78b900`. The `17-red` receipt under `.local/task-runs/dsh-learn-roadmap-48/g5-review-correction/` is separate from the original implementer's receipts: five ID cases failed with exit 1. The corrected `checked-coverage` command (scope and exact command in [18's correction](18-link-video-transcript.md#g5-review-correction)) passed 29 PPTX, 61 Word/container and 22 fragment tests in the focused run, PPTX 235/235 branches, exit 0. No ticket status change, aggregate, external content, vendor probe or Host activation.
