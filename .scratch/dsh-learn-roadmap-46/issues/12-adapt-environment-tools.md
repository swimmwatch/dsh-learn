# 12: Validate and dispatch the six processing tool variants

**What to build:** Produce native-compatible request and answer handling for the profile read, four changes and stop, keeping validation, safe typed outcomes and agent context at the feature boundary.

**Blocked by:** 06 (the processors read/result), 07 (authorized change service/outcome).

**Status:** ready-for-agent

**Seam:** Bind concrete lifecycle and public registry only in 14–15. Use the existing tool conventions and controlled feature operations, not a new tool runner.

**Inputs:** [Spec D1/D3](../spec.md#L42-L46), [six variants and outcomes](../spec.md#L55-L67); [read](../../../docs/contracts/creation-materials.md#L20-L49), [common changes](../../../docs/contracts/creation-materials.md#L2300-L2333), [stop](../../../docs/contracts/creation-materials.md#L2833-L2859); [existing native request boundary](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L132-L189).

**Screen and states:** No screen or board. `ProcessorsView` for read/stop; native outcomes `applied`, `already-applied`, `declined`, `no-answer`, `consequences-changed`; errors carry no private details.

**Expected files:** `packages/learn/src/host/materials/tools/processing-tool-requests.ts`, `packages/learn/src/host/materials/tools/processing-tool-dispatch.ts`, `packages/learn/src/host/materials/tools/processing-tool-results.ts`, `tests/host/materials/processing-tool-requests.test.ts`, `tests/host/materials/processing-tool-dispatch.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-02/06/16; `learn_profile_read:processors`, four `learn_environment_change` processing variants, `learn_stop:processing-environment` | Assert independent native variant/field/error literals and no secrets at the same request/answer boundary used by the shipped tools. |

## Acceptance criteria

- [ ] Request shapes accept only `view: 'processors'` or the contracted `kind` for a change or stop. Reject extra course, route, version or path inputs via the existing typed tool-boundary semantics.
- [ ] Forward caller and cancellation only to the appropriate feature operation; do not let chat turn cancellation terminate an acknowledged background change or bypass native context/access rules.
- [ ] Return the contracted `ProcessorsView` or `ConfirmationOutcome.processingEnvironment` and exact typed error details including `failedChecks`, `environment: 'processing'`/`pendingChange`, denied action and confirmation-unavailable reason. No credentials, port, path, provider side effect, panel event or continuation protocol added.
- [ ] Controlled course-tool-boundary cases cover literal variants, invalid input and safe outcome framing; no edit to the current registry or course operations in this ticket.
