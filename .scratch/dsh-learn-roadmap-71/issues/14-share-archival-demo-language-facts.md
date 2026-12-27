# 14: Share the archived demo language and filename contract

**What to build:** Keep the standalone demo selector and submitted source coherent without changing a recorded historical result or the demo’s defaults.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** resolved

**Finding IDs:** EP-2.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D10](../spec.md#L89-L92) (`spec.md:89–92`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [selector and default](../../../.scratch/exercise-mvp/src/client/index.html#L18-L29) (`index.html:18–29`).
- [editor and request](../../../.scratch/exercise-mvp/src/client/main.js#L8-L36) (`main.js:8–36,125–155`).
- [runner-owned language routing](../../../.scratch/exercise-mvp/src/server/runner.js#L10-L23) (`runner.js:10–23,38–42,104–125`).
- [existing own parser/validation checks](../../../.scratch/exercise-mvp/tests/runner.test.js#L1-L22) (`runner.test.js:1–22`).
- [historical scope and provenance](../../../.scratch/exercise-mvp/README.md#L1-L7) (`README.md:1–7,22–28`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `.scratch/exercise-mvp/src/client/index.html`
- `.scratch/exercise-mvp/src/client/main.js`
- `.scratch/exercise-mvp/src/server/runner.js`
- `.scratch/exercise-mvp/src/languages.js (new direct shared facts only)`
- `.scratch/exercise-mvp/tests/runner.test.js`

## Acceptance criteria

- [ ] One authored language/filename table serves the existing editor, selector and runner. Preserve option order/default/labels, starter code, editor modes, filenames, image pins and the existing input/result contract.
- [ ] Use the owned config/request seam with independent IDs, order, filenames and valid/refused requests. Do not run vendors or alter original captures, fixtures from upstream, package locks, dated results or observation semantics; cite the Survey pin as the original evidence.

## Comments

- 2026-12-27 — Group 2 checked candidate `c77ceaf34c585f9c6377a967e02772896bfac7f5`. Shared ordered language, label and filename configuration in authored archival code. Default, exact parser/argv inputs and UTF-8 limit verified with synthetic input; captures and vendor originals unchanged.
- 2026-12-27 — Standards and Spec verified at the group review and same-reviewer targeted recheck of `c7c07e394589affddf47e9fb642928281d63183d`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,242 passed, 3 existing skips, 90 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
