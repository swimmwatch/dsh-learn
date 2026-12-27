# 40: Decouple the diagnostic fixture from parameter order

**Status:** ready-for-agent

**Blocked by:** [19](19-own-storage-failure-evidence.md)

**Second-pass finding:** ST-NEW-1, minor, checklist 16. The test's diagnostic capture extracts the opener's second parameter type, although it only records an input against independently expected exact diagnostic shapes.

## Expected write set

- `tests/integration/storage-medium-errors.test.ts` (change the diagnostic capture type only, at line 11 of the reviewed source).

## Acceptance criteria

- [ ] Keep all 12 synthetic cases and independent exact diagnostic and refusal assertions, including one actual opener call and no raw cause leakage. Do not alter production or exercise a real fault.
- [ ] Confirm the focused suite and unchanged aggregate gate, then obtain the same reviewer's targeted verification.
