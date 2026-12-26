# 19: Complete substituted check-flow coverage

**What to build:** Add regression tests for the 17 measured uncovered branches in the preserved ticket 07 candidate. Extend the existing substituted-driver and harmless-fixture tests without changing production code, expectations, or thresholds.

**Blocked by:** Dot's direct approval of the [measured remainder](#measured-remainder). Resume only from exact local `51ab4f7cd7c9a653c98ea09936f2b8a828158906`, which retains the exact [07 candidate](07-check-result.md) `b3a53de3b2bf6f2f3eaabfaa8d9dac11de457a08`. Do not merge either candidate before the combined check passes.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/issues/07-check-result.md:22–26` and `.scratch/dsh-learn-roadmap-56/spec.md:38–40,44–47,56` — preserved acceptance, defensive validation and substituted-driver test seam.
- `docs/contracts/exercises.md:2589–2592,2601–2625,2844–2865,2903–2916` — file and stream bounds, report outcome priority and cleanup.
- At the candidate, `packages/learn/src/host/practice/service/runner/check-input.ts:1–67`, `check-output.ts:1–59`, `check-run.ts:1–63`, `docker-engine.ts:1–67` (all under the same `runner/` directory), and `tests/host/practice/check-run.test.ts:1–85` — measured uncovered code and existing tests. Use the retained `ticket-07-check-native.log` and the candidate's existing coverage artifacts to locate the uncovered branches; do not retry the original patch.

## Expected changes

- `tests/host/practice/check-run.test.ts` only. No production, fixture-source, coverage configuration or dependency changes; reuse the current test helpers.
- Initial test-only budget: one file, up to 150 changed test lines, up to five full code inputs and 40,000 bytes of actual implementation documents. For the proposed continuation see the measured remainder below. Never exceed the hard caps in [Task size](../../../docs/agents/task-size.md#size).

## Acceptance criteria

- [ ] Cover the ten remaining input branches with harmless relative-file fixtures, including rejected inputs and boundary cases. Assert accepted transfer or safe rejection and no driver start for rejected input, as applicable.
- [ ] Cover the two remaining output, four check-flow and one driver-boundary branches through the existing substituted driver. Assert the observable bounded stream, outcome or exact cleanup behavior for each case; preserve the existing timeout, stop and OOM precedence tests and all original 07 criteria. Do not start Docker, a live stand or fixture code.
- [ ] Run `pnpm run check` on the combined candidate plus test commit. All existing and new tests must pass, the 17 measured branches must be covered with the unchanged 100% threshold, and the offline stand-helper stage must pass. Preserve full stdout and stderr. Report counts and exact commits before normal integration and the single Group 4 review.

## Measured remainder

The test-only slice changed one file (+99/−2), covering 10 input, one output and three flow branches. `ticket-19-check.s2AjB4.log:91–108` records 466 passing tests and 560/563 branches (exit 1). `ticket-19-stand.TnSz4h.log:13–19` records the separately run 31 passing offline helper tests (exit 0). The logs and `coverage/lcov.info` remain in the local 19 worktree. Independent read-only verification found only the following missed branches; unrelated uncovered lines/functions are not in scope.

| Miss at `51ab4f7` | Supported call sites and proposed change | Regression evidence |
| --- | --- | --- |
| `check-run.ts:26`; LCOV 1101 | `check-run.ts:47–60` binds the active operations before `lifecycle.run`; `container-run.ts:26–36` calls create inside that run, and `docker-engine.ts:15–17` requires `Promise<string>`. Use the bound create operation without the duplicate nullish-to-empty fallback. Keep rejection, the lifecycle's missing-ID check, admission and exact cleanup. | Existing substituted create/start, busy, interrupt and cleanup tests must still pass; preserve no driver call on rejected input. |
| `check-output.ts:55`; LCOV 1054 | Its check-flow caller is `check-run.ts:38–44,56–57`, supplying only a shipped pin. `runner-profiles.ts:45–53` takes all pins from the existing report rules; `runner-outcome.ts:45–66` also serves generic parsed evidence. Use the existing classifier's pin boundary to produce the fail-closed check result in one place, without a second check-flow fallback. Keep generic parsed evidence where supported and never return a parsed success for an unrecognised check profile. | Preserve timeout/stop/OOM priority, invalid or absent reports, all archived cases and the existing generic classifier tests. If the classifier boundary changes, check its supported unknown-profile behavior directly, not by falsifying a shipped profile. |
| `docker-engine.ts:47`; LCOV 1339 | The report argument call at `check-run.ts:48` receives settings only from `container-run.ts:28–36` and `container-settings.ts:23–49`; the producer owns the fixed entrypoint and pinned image. Carry that existing fact at the typed producer/driver boundary instead of rediscovering it in an untyped tail. Remove the runtime tail guard only if the unvalidated path is eliminated by construction; otherwise retain it and stop for evidence of a supported caller. | Existing substituted transfer test asserts the exact pinned image, entrypoint, no pull and restricted settings. Preserve all rejection and ownership tests; no malformed internal argv substitute just to reach coverage. |

Proposed cumulative write set for 19, including the 101 already changed test lines: `tests/host/practice/check-run.test.ts`; `packages/learn/src/host/practice/service/runner/check-run.ts`, `check-output.ts`, `docker-engine.ts`, `container-settings.ts`; and `packages/learn/src/host/practice/model/runner-outcome.ts` only if needed for the single classifier boundary. At most 190 additional changed lines (291 cumulative), six files, ten full code reads and 40,000 bytes of actual implementation documents. Read only the cited ranges plus the precise existing definitions/tests needed for the typed boundaries. No new abstraction, parser, route or capability; no coverage configuration, dependency or unrelated edits. Stop if preserving a real guard or its contract cannot be demonstrated within this scope. Pass the original acceptance criteria with all 466 existing tests retained, any new regressions, the unchanged 100% branch gate and the offline helper stage in the same full check before integration.

## Comments

- 2026-12-25 UTC — Decided by Dot: approved the measured remainder after directly reading the map and tickets 07 and 19 at `d65cc46d267cdba121208acc18dcb5f2f5b2bfdd`. Preserve the lifecycle missing-ID error, generic classifier behavior, pinned settings and ownership; remove the argv tail check only by eliminating the unvalidated path.
- 2026-12-25 UTC — Resolved with `108ccee` (226 changed lines in six files, including the preceding test slice). The combined candidate passed 467 main tests, 31 offline helpers and 557/557 branches before integration. The final group check and targeted reviews are recorded in [the plan](../map.md#group-4-verification-and-review).
