# 09: Translate pinned pull failure at the existing Docker adapter

**What to build:** Make the installation workflow consume typed facts without changing the supported CLI outcomes or exposing its child output.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** ready-for-agent

**Finding IDs:** PR-1.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D7](../spec.md#L74-L77) (`spec.md:74–77`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [current workflow translation](../../../packages/learn/src/host/practice/service/runner/install-profile.ts#L1-L65) (`install-profile.ts:1–65`).
- [existing process adapter](../../../packages/learn/src/host/practice/service/runner/docker-check-adapter.ts#L1-L36) (`docker-check-adapter.ts:1–36`).
- [typed pull and cancellation owner](../../../packages/learn/src/host/practice/service/runner/profile-state.ts#L45-L69) (`profile-state.ts:45–69`).
- [independent typed outcomes](../../../tests/integration/practice/runner-install-profile.test.ts#L18-L98) (`runner-install-profile.test.ts:18–98`).
- [adapter and error ownership](../../../docs/ARCHITECTURE.md#L26-L47) (`ARCHITECTURE.md:26–47,154–156`).
- [typed response contract](../../../docs/contracts/exercises.md#L2978-L2995) (`exercises.md:2978–2995`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/practice/service/runner/install-profile.ts`
- `packages/learn/src/host/practice/service/runner/docker-check-adapter.ts`
- `tests/integration/practice/runner-install-profile.test.ts`
- `docs/ARCHITECTURE.md (narrow CLI compatibility exception only)`

## Acceptance criteria

- [ ] The existing adapter prefers an available structured fact on the supported CLI. If only CLI prose exists for a currently supported exact reason, translate only known diagnostics at that adapter into the existing typed outcome; document the narrow compatibility exception. No raw diagnostics in the workflow, public result or log, and no new classifier framework.
- [ ] Keep the existing specific reasons and conservative generic fallback for unrecognized, contradictory or truncated text. Preserve exact platform/image arguments, cancellation, completion on close and all independent typed outcomes.
- [ ] Use synthetic events/ports and the existing owning tests to prove complete success, specific-versus-generic outcomes, aborted close and bytes/arguments; do not test Docker itself or change the approved reason contract.
