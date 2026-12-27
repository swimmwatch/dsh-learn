# 01: Measure the pinned pre-refactor source

**What to build:** Give the maintainer a reproducible diagnostic baseline and record it before changing the measured source. This is the entire first group.

**Blocked by:** None (first group; only after approval)

**Status:** resolved

**Finding IDs:** none — mandatory baseline.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D0](../spec.md#L34-L37) (`spec.md:34–37`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [required counters and acceptance](../../../.scratch/dsh-learn-roadmap/issues/71-refactor-milestone-1.md#L29-L39) (`71-refactor-milestone-1.md:29–39,59–65`).
- [pins, tool revision and baseline record](../../../docs/agents/refactoring.md#L20-L28) (`refactoring.md:20–28,52–68`).
- [existing scripts and installed tools](../../../package.json#L12-L27) (`package.json:12–27,58–69`).
- [owned tooling test project](../../../vitest.config.ts#L14-L39) (`vitest.config.ts:14–39`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `package.json`
- `scripts/measure.ts (new)`
- `tests/tooling/measure.test.ts (new)`
- `checklist.md (baseline evidence only)`

## Acceptance criteria

- [ ] Expose one `pnpm run measure` Node script using the existing workspace only; it is read-only, has no feature options, no threshold and stays outside `check`.
- [ ] On a small owned fixture, verify independent expected source/test file and line counts, median/largest file, folders over 20 files, same-folder single-importer files, one-user exports, `Parameters<`/`ReturnType<`, functions with more than four parameters, empty `catch` blocks and repeated helper names; include role/scope and deterministic output.
- [ ] Commit the tool and immediately run that exact tool revision against exact source `29105af4e7c268448ce39c1e206c4249fdfd4e6d`, using a Task-local read-only materialization if needed. The measured source must not include the new tool or any refactor. Record the full source/tool SHAs, scope, complete metrics and successful exit in the checklist before closing this ticket or opening group 2.
- [ ] Leave all measured product, test and archival source from the pin unchanged before the baseline; no stand or runtime product run.

## Comments

- 2026-12-27 — Group 1 only. Measurement command and owned fixtures integrated. [Pinned baseline](../checklist.md#pinned-baseline): source `29105af4e7c268448ce39c1e206c4249fdfd4e6d`, executed tool `b4d57659a8a5d2f0c2e15506b5968591605aeb12`, exit 0 with empty stderr. The exact archived tree was verified byte for byte; the final tool `6654e5c67c89ebea943f50f9bf874091bd2f1e3a` corrects two additional proven binding cases. The original source has neither, and the final follow-up did not rerun or overwrite the baseline. Use the same executed measurement revision for the comparison columns.
- 2026-12-27 — Standards and Spec reviewed against `37bd19b1cc79d6c6d466ea6579396dda4035b794`. Fixed extension ownership/naming, literal CommonJS/dynamic load and export-use coverage, archived helper scope, and the two binding regressions identified on the targeted pass. The same reviewers closed their respective findings; no confirmed finding remains open on ticket 01. The integrated code at `efbfd19b25053298154cb012f630b8a619a4295f` was a fast-forward of the checked ticket.
- 2026-12-27 — Frozen install, independent fixture (four tests after corrections), whitespace and full commit-message lint passed. Two initial default full checks failed on the existing 5-second storage-generation shape test timeout, not a digest mismatch. The same test file passed in isolation and in unchanged full checks with `VITEST_MAX_WORKERS=2`; final full exit 0, 2,220 Node/Client tests passed, 3 existing skips, 49 offline stand-helper tests passed. No changes to selection, thresholds or timeout. Safe stdout, stderr, exit, red/green and self-check evidence are retained in `.local/task-runs/dsh-learn-roadmap-71/group-1/`. No stand, other group or pull request was started.
