# 12: Recover changes and remove only owned profiles

**What to build:** Recover interrupted profile changes honestly on process restart and perform `remove-profile` and `remove-all` through the same typed change API and ownership boundary. Do not remove the execution server program itself.

**Blocked by:** [10](10-profile-readiness.md) — durable profile state and real change integration; exact cleanup from 03 and the typed change protocol from 05 are inherited. No dependency on ticket 11.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:36,40,47–48,58` — D3/D7, T2/T3 and criterion 5. `.scratch/dsh-learn-roadmap/issues/56-closed-container.md:64–79,85–96,132–139` — stop, state, repeat and cleanup.
- `docs/contracts/exercises.md:2635–2648,2801–2825,2840–2842,3008–3014` — changes, restart and exact ownership; read server-side recovery only, not the submission flow.

## Expected changes

- `packages/learn/src/host/practice/service/runner/remove-profile.ts`, `recover-changes.ts`, `change-state.ts`, `change-coordinator.ts`, `profile-state.ts` (same `runner/` directory); attach removal and restart recovery through the existing coordinator, without changing verification or the listener.
- `tests/integration/practice/runner-recovery.test.ts`.
- Budget: 6 files, up to 285 changed lines, at most 9 code files read in full.

## Acceptance criteria

- [ ] Removal waits for active work; a started removal continues on `stopChange`. Both remove operations affect only the intended owned objects and state using the existing ownership boundary.
- [ ] After a restart at every applicable change step, interrupted change state is `failed` with a reason; repetition uses a new change ID and reuses finished layers. Recovery does not execute the check again or invent a report.
- [ ] Native IPC tests with substituted Docker cover known/unknown operations, stop, restart, exact cleanup and unrelated containers, images and volumes remaining intact. Physical interrupted download and foreign-object coexistence are verified only in product check.

## Comments

- 2026-12-25 UTC — The first pass stopped without changes at `ffec8576d4b95e3cadf44d46775743d2b9f9dfce`. `change-coordinator.ts:19–35` and `profile-state.ts:14–26` keep change IDs, profile state and proof in memory; `install-profile.ts:47–68` provides no durable state to those owners. Native cleanup currently acts on exact known containers only, not discovery or image ownership. The pass read seven full code files and 46,216 bytes of implementation documents, above the 40,000-byte cap. No full check was run on the unchanged tree. Keep 12 unresolved; [33](33-runner-restart-state.md) proposes the first bounded prerequisite without moving ownership to the plugin or starting a second recovery system.
- Independent planning while 33/35 remain unmerged: contract `docs/contracts/exercises.md:2840–2842,3008–3014` separates active-work waiting and exact startup discovery from profile-state persistence. At `ced0f913`, `check-run.ts:22–45` holds one active operation but exports no wait for confirmed inactivity; `owned-cleanup.ts:25–39,55–62` acts on given exact targets, not discovery. First pin down the smallest typed observation/wait seam and verify identity before mutation; unknown or ambiguous observations must not unblock admission. Specify a disjoint write set for this prerequisite before implementation. Serialization of removal and profile-state publication follows the state handoff. Do not enumerate or remove foreign resources, or infer ownership of any image from a digest, pull, tag or shared layer cache alone. No ownership-qualified image deletion is approved without evidence; no new recovery system.
- After the checked 35 handoff, the proposed disjoint prerequisites are [36](36-discover-owned-checks.md) (observation only) and [37](37-await-owned-check-inactivity.md) (fenced wait only). They require direct approval and stay unmerged for 12. The next 12 integration plan must name the actual startup and removal composition paths after those interfaces are verified. That integration must use the existing exact cleanup and coordinator, reconcile before new work, and preserve the started-removal stop semantics. Do not claim removal of unmarked/shared images or directories with unconfirmed ownership; record any remaining gap before adding mutations.
- Current integration order: preserve the exact `44136d0` state chain, plus the passing 36 `d9a1548` and the tested 37 remainder once approved and complete. In `install-profile.ts`, compose discovery with the same local command and exact native cleanup before new work is admitted; `unknown` is not success and an empty list cannot settle a pending create. In the existing change coordinator, dispatch removal through the same check owner's fenced scope, with exact identity rechecked at each mutation. Persist confirmed profile removal through the existing state queue; an unconfirmed cleanup or write must not become success. Proposed owners are `install-profile.ts`, `change-coordinator.ts`, `profile-state.ts`, `restore-runner-state.ts`, a narrow `remove-profile.ts` if needed, and `tests/integration/practice/runner-recovery.test.ts`; confirm the write set against completed 37 before implementation. This outline does not authorize removal of any image, volume or directory without exact authority and does not change the roadmap Task 31 production handoff.
- Retained `bc3cb45eeabd52a2d944354bc093babe2a00f5d8` as the passing startup slice (238 changed lines, five paths; 815+31, 1307/1307, exit 0). Both removal requests still take the old rejection path; this is not the final behavior. Contract lines 2285 and 3014 require retaining shared and foreign objects, not failing removal merely because they remain. The measured remaining work and criterion-to-test mapping are in [38](38-complete-owned-removal-and-restart.md); direct approval is required before editing. Keep the saved partial and do not rerun it solely for the plan.
- Resolved through 33–38 and the [reviewed Group 7 corrections](../map.md#group-7-verification-and-review). Exact startup reconciliation does not replay; removal keeps the inactivity fence through one confirmed terminal snapshot. Selected removal cleans only associated owned checks. Unknown dispatched creates remain fenced unless authoritative evidence settles them. Physical validation and Task 31 production process admission are separate.
