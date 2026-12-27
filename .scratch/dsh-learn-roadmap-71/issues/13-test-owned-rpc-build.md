# 13: Exercise the owned RPC build boundary instead of vendor faults

**What to build:** Keep a regression that fails for an actionable mistake in our build and no redundant assertion about dependency internals.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** ready-for-agent

**Finding IDs:** TO-3.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D9](../spec.md#L84-L87) (`spec.md:84–87`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [normal owned build and negative cases](../../../tests/tooling/rpc-generator.test.ts#L67-L119) (`rpc-generator.test.ts:67–119,171–200`).
- [our build invocation](../../../scripts/build.ts#L22-L49) (`build.ts:22–49,95–104`).
- [owned package and build checkout contract](../../../docs/RPC-BUILD.md#L12-L28) (`RPC-BUILD.md:12–28`).
- [one ordinary real path](../../../AGENTS.md#L68-L76) (`AGENTS.md:68–76`).

## Reviewed test-value follow-up

D11 / item 43: TA-1. See the [independently reviewed candidates](../checklist.md#independently-reviewed-test-candidates). Delete the direct artifact-writer fault only after retaining the normal build and exact existing owned invalid-configuration/alias/declaration diagnostics. The separate root-discovery vendor check is sequenced in ticket 36.

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `tests/tooling/rpc-generator.test.ts`

## Acceptance criteria

- [ ] Remove the directly exercised dependency-only invalid-argument case only after showing the owned invalid-input case covers the same project risk, or replace it with an owned invocation/diagnostic check through the existing synthesized workspace.
- [ ] Retain the ordinary integration, generated interface expectations and independent error assertions owned by the project. No new vendor fault tests or build behavior changes.
