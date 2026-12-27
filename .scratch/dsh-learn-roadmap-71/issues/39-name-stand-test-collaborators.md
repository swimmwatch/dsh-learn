# 39: Name the existing disposable stop test collaborators

**Status:** ready-for-agent

**Blocked by:** [11](11-prove-disposable-stop-ownership.md), [26](26-name-sample-run-ownership-inputs.md)

**Second-pass finding:** TOOL-AC16, minor, checklist 16. The reviewed stop-ownership fixture indexes three production collaborator types by parameter position, including a nested returned proc entry.

## Expected write set

- `scripts/stand.ts` (name the existing internal stop/proc types and export them as types only).
- `tests/stand/stop-ownership.test.ts` (use those by type-only import, replacing type extractions at lines 39 and 205–206).

## Acceptance criteria

- [ ] Preserve runtime signatures, launcher identity and disposal effects, synthetic facts, assertions and public output. Do not operate any live process or stand.
- [ ] Keep the existing inert success, refusal, cleanup and uncertainty cases and prove they still pass with the unchanged aggregate gate; record targeted verification by the same reviewer.
