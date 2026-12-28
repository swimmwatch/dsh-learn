# 07: Admit only an authorized and acknowledged processing change

**What to build:** At the owned service/question boundary, admit one profile change only after the learner's exact answer, independent native permission, a repeated check of the consequences, and a confirmed deciding write.

**Blocked by:** None (can start immediately). Typed preview, read, write and effect ports cite D3/D6 and can be controlled independently; no shared storage or tool registry edit.

**Status:** ready-for-agent

**Inputs:** [Spec D3/D6](../spec.md#L55-L67), [deciding record](../spec.md#L89-L92); [common changes](../../../docs/contracts/creation-materials.md#L2300-L2333); [DSH question](../../../docs/contracts/conventions.md#L519-L549); [confirmation shape](../../../docs/contracts/entities/changes.md#L123-L178); [profile write scopes](../../../docs/ARCHITECTURE.md#L178-L182).

**Screen and states:** No screen or board; native `processing-environment-change` question. `undecided`, `declined`, `accepted`, and `pendingChange` are not component readiness. `applied` means started.

**Expected files:** `packages/learn/src/host/materials/model/processing-change.ts`, `packages/learn/src/host/materials/service/admit-processing-change.ts`, `packages/learn/src/host/materials/tools/processing-question.ts`, `tests/host/materials/admit-processing-change.test.ts`, `tests/host/materials/processing-question.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-03/05/06/10–12/24; four `learn_environment_change` variants | Assert the owned answer interpretation, one profile admission, ordered confirmation/deciding writes and sanitized outcomes with controlled question/approval/profile ports. |

## Acceptance criteria

- [ ] New change checks eligibility/consequences before asking two native options. Only affirmative button without own text counts. Explicit install refusal is remembered; silence or own text is `no-answer`; denial or missing native question cannot start work.
- [ ] After affirmative answer obtain DSH permission separately, then recheck effects and admission under profile ordering. Changed consequences return `consequences-changed`; two competing chats cannot both start. Waiting for the question holds no profile slot.
- [ ] A new change's effects start only after `confirmations` then acknowledged deciding `pendingChange`. Unknown acknowledgement causes authoritative readback after reopen, never duplicate effects or a false success. Approved work lives past the chat turn.
- [ ] Already applied and exactly resumable work do not ask again. Preserve typed `environment-not-ready`, `environment-busy`, `permission-denied` and `confirmation-unavailable` outcomes; the native wire bridge is 12.
