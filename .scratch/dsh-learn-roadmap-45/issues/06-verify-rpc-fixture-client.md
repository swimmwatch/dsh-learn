# 06: Complete the fixture Client and its lifecycle checks

**What to build:** A separately packable fixture whose native Client consumes the generated Remote contribution and whose later disposable-stand check proves the public RPC behavior across two disconnects.

**Blocked by:** 05 — Generate the fixture Host contract.

**Group:** 5 (starts after all of group 4 is integrated; consumes the fixture from 05, not product error types from 04).

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshot paths: N/A; no fixture screen is needed.

**Budget:** 4 expected changed files, about 260 edited lines; at most 10 complete code reads and 40 KB of document inputs.

## Inputs

- [Spec](../spec.md#implementation-decisions) (34–38), [testing](../spec.md#testing-decisions) (56–58), and [criterion 2](../spec.md#acceptance-criteria) (63).
- [Task contract](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) (63–69, 78–81), [owner answer](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#owner-answers) (138), and [prior trial](../../../docs/research/typed-rpc-and-streams.md#what-was-run) (18–26). [Stand isolation](../../../docs/agents/task-runs.md#disposable-stand) (54–65) is for the later product check.
- Baseline `scripts/stand.ts:166–194`; trial `.scratch/experiments/rpc/packages/learn/src/client/index.ts:17–36`; installed `dsh-api-gateway/README.md:33,58–66` and `dsh-api-gateway/src/index.ts:774–811,835–863`. Use the package and generated boundary from 05.

## Expected changes

- `tests/fixtures/rpc/packages/rpc-fixture/src/client/index.ts` (new), its `package.json`, `tests/tooling/rpc-fixture-package.test.ts` (new), `tests/fixtures/rpc/stand-scenarios.md` (new; later product-check instructions and assertions).
- Use `ctx.remote.$mount()` before the first call, native Cordis injection and the returned disposer. Build the whole fixture through the shared pipeline, and check its archive offline. No profile policy, second transport, new stand loader or running stand in implementation.

## Acceptance criteria

- [x] Offline build, Client type check and archive verification prove declared `./typert` and `./remote` entries and map targets, and keep the fixture out of the product archive.
- [x] Fixture uses the generated Remote contribution with native mount and unmount; later runtime instructions check registration and withdrawal, typed unary success, typed error details and malformed-shape rejection with `endpoint` and `field`.
- [x] Later runtime instructions verify ordered continuation from the last handled cursor after two connection breaks and an unavailable RPC while the fixture is off. They use only the existing disposable stand with `--port 43182` and no model. Do not start it during this ticket.

## Comments

- 2026-12-24 — Integrated `37cc933` and `baf43a0` (six implementation files, 297 edited lines). Decided by Dot: add only a pre-generation declaration and the fixture's Knip registration beyond the four expected files. The strict Client probe checks the actual generated declaration without that fallback. The shared build and offline archive test verify the 14-file fixture, its exports and map sources, and the fixture's absence from the product archive.
- 2026-12-24 — Independent Standards and Spec reviews covered `89cd25f...37cc933`; the same reviewers checked only their findings in `37cc933..baf43a0`. No critical or major findings remain. The correction isolates fixture installation, compares installed bytes with the archive, and distinguishes Client withdrawal from Host unavailability. Decided by Dot: keep the minor duplication of fixture workspace assembly in the runbook rather than add a seventh implementation file or couple the runbook to the test runner.
- 2026-12-24 — The Task integration passed `pnpm run check` (140 regular and 26 offline stand tests) and `pnpm run check:package` (complete product archive). The [runtime scenarios](../../../tests/fixtures/rpc/stand-scenarios.md) are for the later product check on disposable port `43182`, without a model. No live stand, browser or model ran during this ticket.
