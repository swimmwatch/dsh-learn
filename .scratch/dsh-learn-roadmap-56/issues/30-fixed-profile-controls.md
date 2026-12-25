# 30: Qualify the selected profile with six fixed controls

**Blocked by:** Dot's direct approval and the tested [29](29-first-profile-proof.md) candidate. Continue the existing [10](10-profile-readiness.md) chain; do not merge partial readiness.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `docs/contracts/exercises.md:2557–2564,2815,2903–2916`; `.scratch/dsh-learn-roadmap-56/spec.md:37–39,48,54–56`; `.scratch/experiments/README.md:18–33`. Use exact case excerpts only from the tracked `correct`, `wrong`, `syntax-error`, `exception-one-test`, `time-limit` and `memory-limit` records for Python, Go and TypeScript under `.scratch/experiments/exercism/`; only the paired tests and inputs needed to establish supported fixed cases. Archived outcomes are reference data, not current proof. Do not copy or execute the archive harness, carry raw reports, or develop resource-exhaustion payloads. Limit outcomes may be exercised through the existing benign controls and substituted lifecycle; report a missing safe fixture if necessary.
- After 29, read only the runner's ordinary check entry, installed-profile state transition and existing `change-contract.ts:43–57` allowlist. Proposed write set under `packages/learn/src/host/practice/service/runner/`: `profile-state.ts`, `profile-controls.ts`, and at most one fixed input module per shipped language (`profile-controls-python.ts`, `profile-controls-go.ts`, `profile-controls-typescript.ts`); `tests/integration/practice/runner-install-profile.test.ts`. Hard caps: 300 changed lines, these six paths, ten full code reads including aggregate excerpts, 40,000 implementation document bytes and 69 lines per production file. Measure before editing; stop with a measured residual if packing the fixed inputs does not fit. No new fixture framework or dependency.

## Acceptance criteria

- [ ] After complete proof for the current Engine, compare the selected profile's six fixed outcomes using the existing restricted check lifecycle and typed report/limit classifications. Each shipped language gets the same six named categories, not a trial. Preserve profile-specific settings and report precedence. Use server-owned bounded relative inputs only.
- [ ] Substituted IPC tests cover all-success, a named mismatch, cancellation and another profile remaining unchanged. Only the six expected outcomes mark the selected profile ready. Missing fixture data or unconfirmed outcomes fail, and stopping does not discard downloaded layers. Full check without real Docker, fixture execution or stand; keep unmerged pending combined review. Product check still needs 18 new physical controls and each first-language permutation.

## Comments

- 2026-12-25 UTC — Resolved with `86ae2d7`, 32 and the [reviewed Group 6 corrections](../map.md#group-6-verification-and-review). Fixed controls qualify only the selected profile after six confirmed outcomes. Exact-image physical validation remains pending.

- 2026-12-25 UTC — Decided by Dot: do not copy the archived indefinite waits or uncapped allocations. `86ae2d76eca0ca5de60676204ff70a5336362d38` preserves four fixed report controls and one finite deadline case per pin, with no memory pass or premature readiness. Six files, +286/−13; all 713 main tests passed, but the full check exited 1 at 989/1007 branches. The skipped helper stage passed separately (31/31); this is not a green full check. Retain the candidate unmerged. [32](32-complete-profile-qualification.md) proposes only the missing bounded controls, profile state and regression coverage.
