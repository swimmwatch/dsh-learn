# 11: Finish confirmed removal of only owned processing assets

**What to build:** Show removal consequences and then remove only this profile's owned processing environment; safe reentry after interruption does not ask again or clear unrelated state.

**Blocked by:** 02 (owned asset evidence), 03 (owned process retirement), 07 (confirmed removal and durable admission). No dependency on install, repair or update orchestration.

**Status:** ready-for-agent

**Inputs:** [Spec D3/D5](../spec.md#L59-L67), [removal states](../spec.md#L85-L87); [remove contract](../../../docs/contracts/creation-materials.md#L2717-L2729), [stop](../../../docs/contracts/creation-materials.md#L2833-L2859); [generation/ownership](../../../docs/contracts/entities/persistence.md#L55-L69).

**Screen and states:** No screen or board. Installed → `removing` → `not-installed`; interruption or stop leaves `removing`.

**Expected files:** `packages/learn/src/host/materials/service/remove-processing.ts`, `packages/learn/src/host/materials/service/remove-processing-assets.ts`, `tests/host/materials/remove-processing.test.ts`, `tests/host/materials/remove-processing-assets.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-02/08/12; `remove-processing`, stop while removing | Assert the authorized removal plan, actual owned effects and retry state with controlled process/engine evidence and temporary owned/foreign sentinels. |

## Acceptance criteria

- [ ] Preview shows freed space (unknown is not zero), consequences and the affected-courses field, empty until DSL-47. Nothing to remove is `already-applied`; stale or denied approval removes nothing.
- [ ] Only after a confirmed removal, stop owned processes and remove owned binaries, weights, images, partials and derived Qdrant data. Leave materials, results, lessons, code practice, Docker, foreign assets and retained cloud choices/consents untouched.
- [ ] Stop cannot reverse started deletion. On failure/interruption keep `removing` and resume without asking again; clear the pending change and return `not-installed` only after owned cleanup finishes. Unknown generation or unproved ownership forbids destructive cleanup.
- [ ] Controlled tests observe precise affected files and steps on retry. Do not exercise deletion against a Worker or the lasting stand.
