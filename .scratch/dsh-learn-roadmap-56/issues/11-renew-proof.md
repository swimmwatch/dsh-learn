# 11: Renew proof after the Engine changes

**What to build:** Expose the existing `verify` change on an installed profile after Docker changes version. Keep status unproved until all restrictions pass again, without downloading or repeating successful controls.

**Blocked by:** [10](10-profile-readiness.md) — installed profile state and first proof are inputs to verification.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:36–37,47,57` — D3/D4, T2 and criterion 4.
- `docs/contracts/exercises.md:2530–2555,2680–2682,2801–2815` — proof invalidation, `verify`, and `profile-not-found`; `docs/business-logic/code-practice.md:46–50,339–343` — ENV-36 and LIMIT-13/15/16.

## Expected changes

- `packages/learn/src/host/practice/service/runner/verify-profile.ts`, `engine-status.ts`, `local-server.ts` (same `runner/` directory); attach `verify` through the existing change dispatch, without modifying recovery or removal.
- `tests/integration/practice/runner-verify.test.ts`.
- Budget: 4 files, up to 180 changed lines, at most 8 code files read in full.

## Acceptance criteria

- [ ] Status acknowledges version change while invalidating proof; protected checks cannot proceed on stale or failed proof. No public run or release gate is added.
- [ ] `verify` without an installed profile returns `profile-not-found`. With one, successful proof restores readiness evidence for the current Engine, and a failure names the restriction and leaves proof unset.
- [ ] Native IPC test with substituted Docker observes no download or controls during renewal and no automatic repeat of a failed proof. Sending `verify` from the plugin lifecycle remains Task 31.

## Comments

- Resolved with `cc78ca1` and the [reviewed Group 7 corrections](../map.md#group-7-verification-and-review). Renewal selects a ready installed profile; explicit failure clears proof for the same Engine without a pull or repeated controls. The approved path forecast shifted from 180 lines/four files to 296/five; the hard cap was met.
