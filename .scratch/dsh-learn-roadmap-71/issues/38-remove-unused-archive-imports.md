# 38: Remove unused imports from two authored archive scripts

**Status:** resolved

**Blocked by:** [15](15-preserve-archival-probe-results.md)

**Second-pass finding:** AR-SP1, minor, checklist 13. At the independently reviewed source `6c39e64f2dbc12d5050730a4082e1fa8be06b700`, the touched imports `io`, `contextlib` and `glob` have no references in their modules.

## Expected write set

- `.scratch/experiments/exercism/sql_types.py` (line 9, remove only `io`/`contextlib`).
- `.scratch/experiments/mineru/deskew_known.py` (line 2, remove only `glob`).

## Acceptance criteria

- [ ] Keep all remaining bindings, module bodies, arguments, archived results and external data unchanged. Confirm the exact import-only diff and Python syntax without executing either script or its dependencies.
- [ ] Record the unchanged full project check and the independent targeted recheck. Do not replay an experiment.

## Comments

- 2026-12-27 — Corrected at `9b5d6ab92eb0553a167c3ff3772077914a1eecba`. AR-SP1: removed only unused io/contextlib/glob imports. Remaining bytes and syntax state unchanged, 551 other tracked archive records verified; no experiment replay. Same original second-pass reviewer verified only the correction. Integrated check `c0cdf3a93499752d3dda7e732ed38de6de18e044` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests; archive check exit 0. No live stand.
