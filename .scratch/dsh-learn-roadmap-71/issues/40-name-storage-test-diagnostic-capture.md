# 40: Decouple the diagnostic fixture from parameter order

**Status:** resolved

**Blocked by:** [19](19-own-storage-failure-evidence.md)

**Second-pass finding:** ST-NEW-1, minor, checklist 16. The test's diagnostic capture extracts the opener's second parameter type, although it only records an input against independently expected exact diagnostic shapes.

## Expected write set

- `tests/integration/storage-medium-errors.test.ts` (change the diagnostic capture type only, at line 11 of the reviewed source).

## Acceptance criteria

- [ ] Keep all 12 synthetic cases and independent exact diagnostic and refusal assertions, including one actual opener call and no raw cause leakage. Do not alter production or exercise a real fault.
- [ ] Confirm the focused suite and unchanged aggregate gate, then obtain the same reviewer's targeted verification.

## Comments

- 2026-12-27 — Corrected at `5dbf197924da5a30c031ac86e3509d21dbb4ea2c`. ST-NEW-1: the diagnostic recorder no longer indexes opener parameters. All 12 synthetic cases and independent exact bounded warning, outcome and no-raw-text assertions remain. Same original second-pass reviewer verified only the correction. Integrated check `c0cdf3a93499752d3dda7e732ed38de6de18e044` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests; archive check exit 0. No live stand.
