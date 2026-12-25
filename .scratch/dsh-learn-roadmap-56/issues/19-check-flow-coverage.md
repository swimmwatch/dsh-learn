# 19: Complete substituted check-flow coverage

**What to build:** Add regression tests for the 17 measured uncovered branches in the preserved ticket 07 candidate. Extend the existing substituted-driver and harmless-fixture tests without changing production code, expectations, or thresholds.

**Blocked by:** Dot's direct approval of this revision and the exact local [07 candidate](07-check-result.md) `b3a53de3b2bf6f2f3eaabfaa8d9dac11de457a08` as the implementation base. Do not merge the candidate before this slice passes the combined check.

**Status:** ready-for-agent

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/issues/07-check-result.md:22–26` and `.scratch/dsh-learn-roadmap-56/spec.md:38–40,44–47,56` — preserved acceptance, defensive validation and substituted-driver test seam.
- `docs/contracts/exercises.md:2589–2592,2601–2625,2844–2865,2903–2916` — file and stream bounds, report outcome priority and cleanup.
- At the candidate, `packages/learn/src/host/practice/service/runner/check-input.ts:1–67`, `check-output.ts:1–59`, `check-run.ts:1–63`, `docker-engine.ts:1–67` (all under the same `runner/` directory), and `tests/host/practice/check-run.test.ts:1–85` — measured uncovered code and existing tests. Use the retained `ticket-07-check-native.log` and the candidate's existing coverage artifacts to locate the uncovered branches; do not retry the original patch.

## Expected changes

- `tests/host/practice/check-run.test.ts` only. No production, fixture-source, coverage configuration or dependency changes; reuse the current test helpers.
- Budget: one file, up to 150 changed test lines, up to five full code inputs and 40,000 bytes of actual implementation documents. Never exceed the hard caps in [Task size](../../../docs/agents/task-size.md#size).

## Acceptance criteria

- [ ] Cover the ten remaining input branches with harmless relative-file fixtures, including rejected inputs and boundary cases. Assert accepted transfer or safe rejection and no driver start for rejected input, as applicable.
- [ ] Cover the two remaining output, four check-flow and one driver-boundary branches through the existing substituted driver. Assert the observable bounded stream, outcome or exact cleanup behavior for each case; preserve the existing timeout, stop and OOM precedence tests and all original 07 criteria. Do not start Docker, a live stand or fixture code.
- [ ] Run `pnpm run check` on the combined candidate plus test commit. All existing and new tests must pass, the 17 measured branches must be covered with the unchanged 100% threshold, and the offline stand-helper stage must pass. Preserve full stdout and stderr. Report counts and exact commits before normal integration and the single Group 4 review.
