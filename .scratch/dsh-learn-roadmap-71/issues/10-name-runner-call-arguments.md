# 10: Name the facts that travel together in profile calls

**What to build:** Make private profile/control and client calls readable without guessing six argument positions or changing runner lifecycle.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** resolved

**Finding IDs:** PR-2.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D7](../spec.md#L74-L77) (`spec.md:74–77`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [qualification call collaborators](../../../packages/learn/src/host/practice/service/runner/profile-controls.ts#L30-L64) (`profile-controls.ts:30–64`).
- [current call owner](../../../packages/learn/src/host/practice/service/runner/profile-state.ts#L41-L69) (`profile-state.ts:41–69`).
- [private waits and calls](../../../packages/learn/src/host/practice/service/runner-client.ts#L13-L54) (`runner-client.ts:13–54`).
- [owned command fixture](../../../tests/integration/practice/runner-changes.test.ts#L1-L95) (`runner-changes.test.ts:1–95`).
- [typed reply fixture](../../../tests/integration/practice/runner-change-replies.test.ts#L1-L95) (`runner-change-replies.test.ts:1–95`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/practice/service/runner/profile-controls.ts`
- `packages/learn/src/host/practice/service/runner/profile-state.ts`
- `packages/learn/src/host/practice/service/runner-client.ts`
- `tests/integration/practice/runner-changes.test.ts`
- `tests/integration/practice/runner-change-replies.test.ts`

## Acceptance criteria

- [ ] Group actual control/command facts by the existing owner, not a generic runner abstraction. Do not edit the Docker pull classifier or its fixtures.
- [ ] Preserve exact target, wait, signal, command arguments, ownership, cancellation and typed reply behavior. Verify them through the current private request/control substitutes without running the vendor.

## Comments

- 2026-12-27 — Group 2 checked candidate `10d94ed154c816089565cf13f7a01de62cf0a794`. Named selected-profile and runner call inputs without changing GET/PUT/POST, run identity, deadlines, cancellation, typed replies or ordering. Existing driver not started.
- 2026-12-27 — Standards and Spec verified at the group review and same-reviewer targeted recheck of `c7c07e394589affddf47e9fb642928281d63183d`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,242 passed, 3 existing skips, 90 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
