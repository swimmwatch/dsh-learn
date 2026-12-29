# 12: Validate and dispatch the six processing tool variants

**What to build:** Produce native-compatible request and answer handling for the profile read, four changes and stop, keeping validation, safe typed outcomes and agent context at the feature boundary.

**Blocked by:** 06 (the processors read/result), 07 (authorized change service/outcome).

**Status:** superseded

**Seam:** Bind concrete lifecycle and public registry only in 14–15. Use the existing tool conventions and controlled feature operations, not a new tool runner.

**Inputs:** [Spec D1/D3](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L42-L46), [six variants and outcomes](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L55-L67); [read](../../../docs/contracts/creation-materials.md#L20-L49), [common changes](../../../docs/contracts/creation-materials.md#L2300-L2333), [stop](../../../docs/contracts/creation-materials.md#L2833-L2859); [existing native request boundary](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L132-L189).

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

- 2026-12-28 — Group 2 Standards ST11/12-ERROR and ST12-FRAME, and Spec S11/12-SEAM and
  S12-REASON closed on targeted rechecks. Semantic replies and safe error details are prepared
  here; the existing native formatter, budgets and registration remain the join in 15.

### Ticket 12 self-check

| Rule | Code | Test |
| --- | --- | --- |
| D1/D3, processors read 20–49, common changes 2300–2310, stop 2833–2839; MENV-02: the six existing processing variants accept only their profile selector, not practice or an addressed course | `processingToolRequests` derives model parameters and closed decoders from the same shapes | `dispatches only the selector on %s for %j`; `advertises only the closed %s request` |
| Existing native request boundary 132–189 and acceptance 1: missing, wrong-type or unknown selectors, and surplus envelope/operation fields (including course, route, version, path and forged consent) receive typed, safe issue paths before dispatch | `requestBoundary`, `issuesFor` | `rejects invalid %s request %j before dispatch` |
| D1 and processors read 28–49; stop 2841–2859: read and stop have no question, return the projected `ProcessorsView`, and stop reports the post-operation view without changing removal | `bindProcessingToolOperations.profileRead`/`.stop`, `prepareProcessingView`; 06 owns nested view projection; lifecycle owns the stop decision | `reads and stops only the profile processing environment without asking or changing it`; `requires a readback instead of reporting stopped when the owned stop is unconfirmed` |
| D3 and common changes 2312–2331; MENV-06: use the calling native question and separate approval; reuse 07 for prechecks, existing authorization, consequence recheck, and deciding acknowledgement. Read and stop receive only the signal; no pre-cancelled invocation is admitted and acknowledged work is independent of the turn | `bindProcessingToolOperations`, `bindProcessingInteraction`; 07 owns authorization order and effect admission | `binds the calling agent and signal to 07 while leaving acknowledged work independent`; `keeps native pre-dispatch and in-flight cancellation without forwarding the call twice`; read/stop test |
| D3/common changes 2322 and `ConfirmationOutcome`; ST07-WIRE: `applied` means started; preserve `already-applied`, `declined`, `no-answer` and `consequences-changed`. Approvals, confirmation ID, learner text as data and the projected environment cross the boundary; unrelated fields get the contracted null/empty values regardless of admission's compatibility fields | `prepareProcessingChange` | `prepares %s %s as a processing-only ConfirmationOutcome for the shared renderer` (including a conflicting `changeNumber`, internal field, and multiline learner text) |
| D3, common changes 2324–2329, and native typed errors: `failedChecks` includes `environment-not-ready`; busy names the processing environment and pending change; denial names the action; unavailable names the correct caller/answerer reason. No provider diagnostics, private addresses or secrets | `ProcessingToolError`, `failedChecksDetails`, `describeFailure`; the unclassified 07 detail string is not a trusted display field, so generic advice directs the caller to projected reasons | `prepares only native-safe fields for %j`; `preserves every safe failed check for the shared native budget owner` |
| Common failure/unknown-outcome conventions: never present cancellation, unconfirmed stop or storage/deciding-write refusal as success | `fail`, `ProcessingToolError` | Cancellation, typed error, and unconfirmed stop cases above; `reports unavailable profile storage instead of a not-installed view` |
| D1/D3, 2333 and 2859; MENV-16 and acceptance 4: supply only the canonical answer and English lead inputs; no panel event, new continuation, lifecycle, access change or duplicate tool registration | `prepareProcessingView`, `prepareProcessingChange`; request and operation adapters remain separate from the registry | Read/stop and change outcome cases assert the unframed handoff; 15 demonstrates native framing at the registry join |

### Group 2 review corrections

| Finding and rule | Code | Test |
| --- | --- | --- |
| ST11/12-ERROR / S11/12-SEAM, persistence 67 and D3: carry removal's typed refusal once, recognize `record-newer`, include only a syntactically safe known `pluginVersion`, and never leak a path or address. | `ProcessingRemovalRefusal`, `unavailableRemoval`; no extra view wrapper or Stop override. | Ticket 11's `composes the real removal reply and compatible-version refusals at the tool adapter` and `prepares only native-safe fields for %j`. |
| S12-REASON, tools 103 and MENV-11: report the checked temporary-space shortage for a second copy, not a generic status read of an otherwise serving profile. All unclassified details remain generic. | `inspectProcessingUpdate` supplies the closed `UPDATE_DISK_SHORTAGE` fact; `failedChecksDetails` translates approved facts without copying raw error values. | Ticket 10's `explains disk shortage for two copies without asking to replace the ready pair`; unclassified diagnostic case in `prepares only native-safe fields for %j`. |
| ST12-FRAME, tools 77–91 and 121–163: the existing native renderer alone owns marker, escaping, envelope, snapshots and answer/error budgets. | `bindProcessingToolOperations` returns `{ answer, variant, status, next }` and raises `ProcessingToolError` with unframed `code`, `problem`, `next` and safe `details`. List length and all sanitized checks remain available for native budgeting. | Exact semantic read/stop and change outcome assertions; `preserves every safe failed check for the shared native budget owner`. Existing course rendering tests retain codec obligations. |

14 supplies the projected view and scoped operations. The generic canonical answer writer is
private to `CourseToolAnswers`, and `CourseToolError` currently accepts only course-specific error
inputs. At the real registry join, 15 must pass the processing metadata and safe refusal through
those existing owners (shared `more` snapshot, 40,000-character answer and 4,000-character error
budget with omission count); it should expose only the needed common entry, not create a second
codec. Native access, unexpected failures and cancellation still belong to the existing wrapper.
The processing variants are not mounted by this ticket.

| Residual finding and rule | Code | Test |
| --- | --- | --- |
| S12-REASON, common changes 2326: keep the current ready version when a pinned successor lacks an approved route. Give that specific next step in `failedChecks.detail` without forwarding raw eligibility or host diagnostics. | `safeCheckDetail` translates only the closed route and disk refusal tags; the existing failure shape and unknown reason fallback stay unchanged. | Ticket 10's `explains no approved route for the pinned successor without asking to replace the ready pair` crosses real typed admission into the adapter; the generic untrusted-detail case remains. |
