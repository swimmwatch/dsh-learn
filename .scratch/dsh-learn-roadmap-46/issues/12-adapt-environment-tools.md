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

## Comments

### Ticket 12 self-check

| Rule | Code | Test |
| --- | --- | --- |
| D1/D3, processors read 20–49, common changes 2300–2310, stop 2833–2839; MENV-02: the six existing processing variants accept only their profile selector, not practice or an addressed course | `processingToolRequests` derives model parameters and closed decoders from the same shapes | `dispatches only the selector on %s for %j`; `advertises only the closed %s request` |
| Existing native request boundary 132–189 and acceptance 1: missing, wrong-type or unknown selectors, and surplus envelope/operation fields (including course, route, version, path and forged consent) receive typed, safe issue paths before dispatch | `requestBoundary`, `issuesFor` | `rejects invalid %s request %j before dispatch` |
| D1 and processors read 28–49; stop 2841–2859: read and stop have no question, return the projected `ProcessorsView`, and stop reports the post-operation view without changing removal | `bindProcessingToolOperations.profileRead`/`.stop`, `frameProcessingView`; 06 owns nested view projection; lifecycle owns the stop decision | `reads and stops only the profile processing environment without asking or changing it`; `requires a readback instead of reporting stopped when the owned stop is unconfirmed` |
| D3 and common changes 2312–2331; MENV-06: use the calling native question and separate approval; reuse 07 for prechecks, existing authorization, consequence recheck, and deciding acknowledgement. Read and stop receive only the signal; no pre-cancelled invocation is admitted and acknowledged work is independent of the turn | `bindProcessingToolOperations`, `bindProcessingInteraction`; 07 owns authorization order and effect admission | `binds the calling agent and signal to 07 while leaving acknowledged work independent`; `keeps native pre-dispatch and in-flight cancellation without forwarding the call twice`; read/stop test |
| D3/common changes 2322 and `ConfirmationOutcome`; ST07-WIRE: `applied` means started; preserve `already-applied`, `declined`, `no-answer` and `consequences-changed`. Approvals, confirmation ID, learner text as data and the projected environment cross the boundary; unrelated fields get the contracted null/empty values regardless of admission's compatibility fields | `frameProcessingChange`, `frame` | `frames %s %s as a processing-only ConfirmationOutcome` (including a conflicting `changeNumber`, internal field, and multiline learner text) |
| D3, common changes 2324–2329, and native typed error frame: `failedChecks` includes `environment-not-ready`; busy names the processing environment and pending change; denial names the action; unavailable names the correct caller/answerer reason. No provider diagnostics, private addresses or secrets | `ProcessingToolError`, `failedChecksDetails`, `errorText`; the unclassified 07 detail string is not a trusted display field, so the fixed advice directs the caller to the projected reasons | `frames only native-safe fields for %j`; `bounds failed check details without echoing diagnostics` |
| Common failure/unknown-outcome conventions: never present cancellation, unconfirmed stop or storage/deciding-write refusal as success | `fail`, `ProcessingToolError` | Cancellation, typed error, and unconfirmed stop cases above; `reports unavailable profile storage instead of a not-installed view` |
| D1/D3, 2333 and 2859; MENV-16 and acceptance 4: native response envelope and English lead only; no panel event, new continuation, lifecycle, access change or duplicate tool registration | `frame` returns `{ answer, text, nextCursor: null }`; request and operation adapters are separate from the registry | Exact wire framing in the read/stop and change outcome cases; 14–15 must still demonstrate the native registry join |

14 supplies the projected view and scoped operations. 15 uses the existing registry/wrapper and must recognize `ProcessingToolError` alongside its existing safe failures; the wrapper still owns unexpected errors and native access. This adapter does not add a continuation for an oversized profile reply; native integration and any reuse of the existing `more` mechanism are outside this ticket.
