# 15: Simplify authored probe helpers without changing historical measurements

**What to build:** Keep the authored archival calculations replayable while removing duplicated or unused helper work and preserving every historical observation.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** resolved

**Finding IDs:** EP-1, RP-1, RP-2.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D10](../spec.md#L89-L92) (`spec.md:89–92`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [authored SQL loader and output](../../../.scratch/experiments/exercism/sql_types.py#L1-L20) (`sql_types.py:1–20,30–43`).
- [unused helper and actual measurements](../../../.scratch/experiments/mineru/checks.py#L7-L41) (`checks.py:7–41`).
- [coarse scoring and refined angle](../../../.scratch/experiments/mineru/deskew.py#L1-L13) (`deskew.py:1–13`).
- [confidence diagnostic range](../../../.scratch/experiments/mineru/deskew_known.py#L1-L16) (`deskew_known.py:1–16`).
- [authorship, captures and provenance](../../../.scratch/experiments/README.md#L18-L62) (`README.md:18–62`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `.scratch/experiments/exercism/sql_types.py`
- `.scratch/experiments/mineru/checks.py`
- `.scratch/experiments/mineru/deskew.py`
- `.scratch/experiments/mineru/deskew_known.py`

## Acceptance criteria

- [ ] Remove only the unused import specification and uncalled metric helper. Preserve loaded SQL cases and actual output metrics and formatting.
- [ ] The authored tilt/confidence probes share the existing coarse preprocessing/scoring owner while preserving the explicit confidence range, default refined angle, thresholds, rounded results and edge labels.
- [ ] Compare on owned deterministic or synthetic cases (interior, flat/edge, explicit/default ranges) and verify untouched original artifacts against the source pin. No vendor runs, source PDFs fetched, or regenerated captures/results.

## Comments

- 2026-12-27 — Group 2 checked candidate `99c77cda432bafa58d92f16be027e3a3314a41d6`. Reused authored preprocessing/coarse score without changing default versus explicit angle ranges, refinement/rounding/confidence or archive data. Eight synthetic cases and unchanged experiment inputs/results verified; no experiment replay.
- 2026-12-27 — Standards and Spec verified at the group review and same-reviewer targeted recheck of `c7c07e394589affddf47e9fb642928281d63183d`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,242 passed, 3 existing skips, 90 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
