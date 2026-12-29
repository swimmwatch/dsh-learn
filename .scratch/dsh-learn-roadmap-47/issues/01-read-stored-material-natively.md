# 01: Read stored material natively

**What to build:** Ask for a saved material in the addressed course and receive a normal `learn_material_read:text` page with its version, result and place through the configured DSH provider, without the DSL-48 recipient gate.

**Blocked by:** None (can start immediately).

**Status:** resolved

**Scope:** D1, US-07/09, T1; MAT-96/102/133/138. This slice restores pages; 03 restores `more` and removes the last consumers of the retired policy. Intermediate groups are not a product release.

**Screen/state IDs and boards:** None. Native chat `text` success, refused address/content and cancellation; no panel details or Penpot boards.

## Inputs

- [Spec D1, T1](../spec.md#d1-native-read-and-search-without-a-second-provider-gate) 56–79, 218–229; [owner correction](../../dsh-learn-roadmap/issues/47-course-knowledge-base.md#owner-answers) 277–287; [text contract](../../../docs/contracts/creation-materials.md#learn_material_readtext) 319–352.
- [Material binding](../../../packages/learn/src/host/materials/index.ts#L77-L127) 77–83, 117–127; [page framing and gate](../../../packages/learn/src/host/materials/tools/material-recipient.ts#L30-L142) 30–68, 94–142; [version and result validation](../../../packages/learn/src/host/materials/service/read-material-page.ts#L70-L130) 70–95, 103–130; [stored result and transcript fence](../../../packages/learn/src/host/materials/storage/material-chat-snapshot.ts#L83-L139) 83–139.
- [Page tests](../../../tests/host/materials/read-material-page.test.ts#L219-L456) 219–456; [native workflow](../../../tests/integration/material-chat-workflow.test.ts#L742-L750) 742–750, 943–954, 1118–1183; [continuation setup](../../../tests/host/materials/material-continuation.test.ts#L118-L127) 118–127, 162–170, 194–201 solely for removing the text fixture argument coherently.

## Expected files

- [Material composition](../../../packages/learn/src/host/materials/index.ts), [material text handler](../../../packages/learn/src/host/materials/tools/material-recipient.ts), [page tests](../../../tests/host/materials/read-material-page.test.ts), [native material chat tests](../../../tests/integration/material-chat-workflow.test.ts). Mechanical adjustment to text-call setup only in the [continuation tests](../../../tests/host/materials/material-continuation.test.ts).
- Estimate: 5 changed files, about 180–260 behavior/test lines plus deletion of proof-only cases. Leave the existing overflow snapshot binding in place only until 03; do not extend or reintroduce a proof requirement for text.

## Acceptance criteria

- [ ] Native `text` succeeds without injected evidence, including absent provider-display metadata; no added question, proof, record, fingerprint check or alternative endpoint is involved in returning pages.
- [ ] The actual addressed read still validates material placement, exact version/result, integrity, bounds and cancellation. Foreign, erased, altered, unavailable or unsettled data cannot produce material text; explicit historical text access stays distinct from searchable versions.
- [ ] Preserve fragment places, gap projection, framing and offset pagination, including a changed result number and independent negative outcomes. Remove obsolete consent cases for text, not the existing access/placement witnesses or the `more` cases assigned to 03.

**Smallest check:** existing native material-chat workflow for unmocked handler composition; existing page tests for readback, typed failure and bounds. Do not start a stand or call a real provider in this ticket.

## Comments

- 2026-12-29 — Implementer self-check. Status remains `ready-for-agent`; the coordinator owns integration and review.

| Rule | Owner | Focused evidence |
| --- | --- | --- |
| D1/T1, owner correction and text contract: native route without recipient evidence or provider label, question, extra endpoint or fallback | [Binding](../../../packages/learn/src/host/materials/index.ts#L117), [text handler](../../../packages/learn/src/host/materials/tools/material-recipient.ts#L114) | [Native workflow](../../../tests/integration/material-chat-workflow.test.ts#L1129), `reads stored text natively without a provider notice and refuses unrelated addresses`: real tools and store, null notice, actual structured and rendered text. The partial PDF workflow also reads with no text substitute. |
| D1/T1 and text contract: addressed course, material and version; live/abort gates; no text on refusal | [Binding](../../../packages/learn/src/host/materials/index.ts#L77), [page selection](../../../packages/learn/src/host/materials/service/read-material-page.ts#L70), [snapshot](../../../packages/learn/src/host/materials/storage/material-chat-snapshot.ts#L83) | Native witness refuses missing material/version, wrong course and the retired caller without a payload. [Snapshot anchor](../../../tests/integration/material-transcript-recovery.test.ts#L260) refuses cancellation, erased, missing and damaged pins. The independent forbidden-source test still asserts no byte reads. |
| Text contract: current/latest/explicit historical version, exact result, safe missing/erased/altered and I/O errors; no search eligibility change | [Page selection](../../../packages/learn/src/host/materials/service/read-material-page.ts#L70), [verified snapshot](../../../packages/learn/src/host/materials/storage/material-chat-snapshot.ts#L100) | [Page tests](../../../tests/host/materials/read-material-page.test.ts) cover exact current address, latest fallback, explicit historical version, mismatched result, erased/missing and sanitized I/O failures. Existing [source reader](../../../tests/integration/reading/source-records.test.ts#L652) and [file reader](../../../tests/integration/host-service.test.ts#L1980) reject foreign, changed, malformed or missing bytes before release. |
| Text contract: places and complete gaps, validation order, bounded whole-fragment framing, offsets and changed result numbers | [Window](../../../packages/learn/src/host/materials/service/read-material-page.ts#L103), [framing](../../../packages/learn/src/host/materials/tools/material-recipient.ts#L36) | [Page tests](../../../tests/host/materials/read-material-page.test.ts) check stored locator and pin, all gaps, literal validation paths, escaped 40,000-character cap, next offset and changed or emptied result. The native partial PDF retains its independent place and gap workflow. |
| D1/T1 intermediate boundary: transcript settlement, guarded overflow, route/conversation isolation and expiry stay unchanged until 03 | [Snapshot](../../../packages/learn/src/host/materials/storage/material-chat-snapshot.ts#L83), [overflow only](../../../packages/learn/src/host/materials/tools/material-recipient.ts#L122), [more binding](../../../packages/learn/src/host/materials/index.ts#L124) | Native `fences list, draft, text and waiting gap choice after a partially applied subtitle update` keeps typed refusal and no text; `keeps lost proof and ordinary more from replaying a real material cursor` retains its continuation-only substitute. [Continuation tests](../../../tests/host/materials/material-continuation.test.ts) retain replay, refusal and expiry assertions; only the text call setup changed. |

Removed checks covered the retired text proof only. Exact-address selection survived in the current-version case; successful paging and changed-result coverage survived in the fresh-offset cases. Independent storage, source, transcript and replay refusals were not removed.

Focused receipts are in `.local/task-runs/dsh-learn-roadmap-47/`, with separate `.stdout`, `.stderr` and `.exit` per stem. All commands ran from the ticket worktree (Node 24.22.3, pnpm 11.9.0) at HEAD/base `77e920ee9fef4a8855f973e4b1808001f8b90eb6` with the indicated patch. The final five-file patch, before this comment, has `git diff --binary | git hash-object --stdin` = `9619c3e15c6d7353ac22b069f7cc52a52cac26e2`.

| Receipt stem | Exact command | Result |
| --- | --- | --- |
| `01-install` | `pnpm install --frozen-lockfile` | Exit 0; approved tree. |
| `01-red`, `01-green` | `pnpm exec vitest run --project node tests/integration/material-chat-workflow.test.ts -t 'reads stored text natively without a provider notice'` | Exit 1 on test-only patch: mounted text returned an error. Exit 1 on first production rerun: read succeeded, but the wrong-course case needed its distinct `course-not-found` literal. Corrected below. |
| `01-focused`, `01-focused-rerun` | `pnpm exec vitest run --project node tests/integration/material-chat-workflow.test.ts tests/host/materials/read-material-page.test.ts tests/host/materials/material-continuation.test.ts` | Exit 0 (24 passed) before and after the final liveness and full refusal-payload assertions. |
| `01-snapshot` | `pnpm exec vitest run --project node tests/integration/material-transcript-recovery.test.ts -t 'rejects an erased, missing or inconsistent result at the exact confirmed text anchor'` | Exit 0 (1 passed). |
| `01-result-bytes` | `pnpm exec vitest run --project node tests/integration/reading/source-records.test.ts -t 'retained, foreign, malformed and lost result bytes cannot furnish an excerpt'` | Exit 0 (1 passed). |
| `01-integrity` | `pnpm exec vitest run --project node tests/integration/host-service.test.ts -t 'reports damage, failed I/O and missing content without returning file bytes'` | Exit 0 (1 passed). |
| `01-tsc` | `pnpm exec tsc --noEmit -p tsconfig.json` | Exit 0; before test-only liveness/payload assertions. |
| `01-lint-rerun`, `01-format-check` | `pnpm exec eslint --max-warnings 0 <files>`; `pnpm exec prettier --check <files>` | Exits 0; `<files>` in order: `packages/learn/src/host/materials/index.ts`, `packages/learn/src/host/materials/tools/material-recipient.ts`, `tests/host/materials/read-material-page.test.ts`, `tests/host/materials/material-continuation.test.ts`, `tests/integration/material-chat-workflow.test.ts`. |

No aggregate, stand, model call, search or continuation-policy change in this ticket. Continuation policy removal is ticket 03.

- 2026-12-29 — Group 1 review corrections; status remains `ready-for-agent`. Unchanged rules and witnesses are above.

| Finding / rule | Owner | Focused evidence |
| --- | --- | --- |
| Standards and Spec, D1/T1, MAT-96/102/133/138: describe ordinary addressed text without a recipient gate; do not describe `more` as unrestricted before 03. | [Native registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L308) and [binding documentation](../../../packages/learn/src/host/materials/index.ts#L72). | Native `reads stored text natively without a provider notice and refuses unrelated addresses` checks the literal registered description, an ordinary successful read and existing address/liveness refusals. |
| Standards and Spec, D1/T1: a late read must neither release a frame nor cache overflow. A thrown abort must retain the native caller reason; a real read failure stays masked. | [Post-await release boundary](../../../packages/learn/src/host/materials/tools/material-recipient.ts#L120), outside the repository sanitizer. | Native `does not release or cache cancelled text when the pending read …` uses the real material binder with a controlled repository. The returned oversized and thrown-abort outcomes both reject with the same reason object and zero overflow calls. The existing page test still masks a real repository exception. |

Checked HEAD/base `9e603b9c02c33b5563d7a1dcf5195a9a4e78153c` plus the test-only or corrected patch as indicated. Receipts in this worktree under `.local/task-runs/dsh-learn-roadmap-47/g1-corrections/` retain separate stdout, stderr and exit; `checked-blobs` identifies the final checked source and test inputs. Commands use `PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH`.

| Exact command | Receipt and result |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/material-chat-workflow.test.ts -t 'does not release or cache cancelled text\|reads stored text natively'` | `01-red` exit 1 (fixture imported a type-only export; stale description independently observed). `01-red-rerun` exit 1, all three findings reproduced: a returned frame with one overflow call, an abort masked as `read-failed`, and stale native description. |
| `pnpm exec vitest run --project node tests/integration/material-chat-workflow.test.ts tests/host/materials/read-material-page.test.ts tests/host/materials/material-continuation.test.ts` | `01-focused-final` exit 0, 26 passed. The repository masking and guarded continuation witnesses still pass. |
| `pnpm exec tsc --noEmit -p tsconfig.json` | `focused-tsc-final` exit 0. |
| `pnpm exec eslint --max-warnings 0 <files>`; `pnpm exec prettier --check <files>` | `focused-lint-final`, `focused-format-final`, both exit 0. Earlier lint receipts retained: initial false positive on the public GGUF URL and missing fixture JSDoc; first retry required addressing its destructured parameter documentation. |

`<files>` in order: `packages/learn/src/host/materials/index.ts`, `packages/learn/src/host/materials/tools/material-recipient.ts`, `packages/learn/src/host/library/tools/register-course-tools.ts`, `tests/integration/material-chat-workflow.test.ts`, `tests/integration/course-onboarding-skill.test.ts`. No aggregate, stand, provider, search or runtime lifecycle verification in this correction. The remaining `more` policy stays with 03.

- 2026-12-29 — Group 1 Standards and Spec reviewed `77e920ee..9e603b9c`. Both found the stale
  model-facing text description and late cancellation at release (major). Correction `0f9a6749`
  addressed both; the same reviewers closed both in the targeted recheck of `af593a92`. The model
  sees the ordinary addressed text route, and post-await cancellation wins before framing or
  overflow caching while preserving its native reason. The focused result was 26 passed, exit 0.
  Original and correction receipts are retained in the Task worktree under
  `.local/task-runs/dsh-learn-roadmap-47/group-1/{01,corrections}/`.

- 2026-12-29 — Test-only aggregate correction; status remains `ready-for-agent`. The coordinator's
  aggregate stopped at branch coverage (9,974/9,975; stand stage not run). The sole uncovered
  branch is the whitespace-only recipient normalization in
  [the safe refusal](../../../packages/learn/src/host/library/tools/course-tool-error.ts#L90).
  The existing [guarded continuation case](../../../tests/host/materials/material-continuation.test.ts#L194)
  now checks that an external recipient with a whitespace-only label and no consent still gets
  `dsh-learn/consent-required` with `recipient: null` for both cached cursors, without a frame.
  This is the retained `more` boundary assigned to 03; production code and gates are unchanged.
  At HEAD/base `c32899109c840ee986b882384e8dad9b4aa12aae` plus test blob
  `eeaa7ada97cc6137e94079ad84766b673a55c0f2`,
  `pnpm exec vitest run --project node tests/host/materials/material-continuation.test.ts`
  passed: 1 file, 3 tests, exit 0. Separate stdout, stderr and exit are under
  `.local/task-runs/dsh-learn-roadmap-47/g1-corrections/01-retained-refusal/` in the correction
  worktree. No coverage rerun, aggregate or stand was run in that worktree.

- 2026-12-29 — Resolved with G1. The same reviewers closed the test-only follow-up on `18b77e47`;
  it changes neither the native text route nor the remaining `more` policy. The
  [group check receipts](../map.md#group-1-check-receipts) include both failed attempts and the
  passing locked run with full branch coverage. Ticket 03 still owns material `more`.
