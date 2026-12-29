# 07: Admit only an authorized and acknowledged processing change

**What to build:** At the owned service/question boundary, admit one profile change only after the learner's exact answer, independent native permission, a repeated check of the consequences, and a confirmed deciding write.

**Blocked by:** None (can start immediately). Typed preview, read, write and effect ports cite D3/D6 and can be controlled independently; no shared storage or tool registry edit.

**Status:** superseded

**Inputs:** [Spec D3/D6](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L55-L67), [deciding record](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L89-L92); [common changes](../../../docs/contracts/creation-materials.md#L2300-L2333); [DSH question](../../../docs/contracts/conventions.md#L519-L549); [confirmation shape](../../../docs/contracts/entities/changes.md#L123-L178); [profile write scopes](../../../docs/ARCHITECTURE.md#L178-L182).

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

## Comments

- 2026-12-28 — Group 1: No blocking finding. ST07-WIRE remains deferred to the existing native
  result framing owner in 12; shared storage and Host integration did not change.

### Ticket 07 self-check

| Rule | Code | Test |
| --- | --- | --- |
| D3/common changes 1–3; MENV-03/05/10–12/24: precheck the chosen server plan before asking, or return the typed unmet requirement without a question | `createProcessingAdmission` inspects before `confirmNew`; `bindProcessingInteraction` sends the full server `detail` unaltered under the change's labels. Eligibility, preview facts and view projection are supplied by the owning ports. | `preserves the typed incompatibility without asking or taking the profile order`; `asks the live caller one native question about the server preview then requests separate permission`; `recognizes the exact refusal option for %s` |
| DSH question 3–6; one blocking two-option native question, no default, exact caller and echoed question ID | `bindProcessingInteraction.ask`, `readAnswer` | `asks the live caller one native question about the server preview then requests separate permission`; `does not authorize a skipped, foreign, ambiguous or malformed native reply`; `does not accept an affirmative item in an unexpected batch` |
| DSH answer table and MENV-06: explicit yes/no only; own text, skipped reply and closed card cannot authorize or be persisted as refusal | `readAnswer`, `questionFailure`, `confirmNew` | `reports learner text as data`; `maps ASK_CANCELLED without provider diagnostics`; `does not request permission or write for an absent decision` |
| DSH answer table: abort cancels; absent service/caller, delegated caller or missing/failing provider are typed and disclose no diagnostics | `bindProcessingInteraction.ask`, `questionFailure`, `confirmNew` | `does not prompt without an injected question service or caller`; `ignores a button reply arriving after turn cancellation`; `maps %s without provider diagnostics` |
| D3/common changes 4 and conventions 549: permission is distinct, only native `allowed-once` grants, rejection returns the requested action | `bindProcessingInteraction.approve`, `confirmNew` | `asks the live caller one native question about the server preview then requests separate permission`; `fails closed on approval outcome %s`; `fails closed if the approval audit rejects`; `does not write or start when separate DSH permission is denied` |
| D3/common changes 5, 2331 and native write scopes: no order held during dialogue; recheck basis and shown facts under profile order; competing chats cannot both start | `confirmNew`, `withinProfile`, `inspect` | `returns consequences-changed when the ordered recheck differs`; `allows a second chat to decide while the first question is still open, then refuses the loser`; `does not turn a stale approval into an implicit resume of another chat’s installation` |
| Confirmation record/answer: profile scope, exact showing, one `main` answer, caller session/call, time received; duplicate call ID is not a new grant | `ProcessingConfirmation`, `confirmNew`, `writeConfirmation`, `finish` | `starts exactly one change after the ordered confirmation and deciding acknowledgements`; `does not use a duplicate call ID as permission to apply a new change` |
| D3/install and MENV-06: persist explicit install refusal only as choice; other refusals do not change the environment | `recordReply`, `declineInstall` | `records refusal for %s but only the install refusal changes the choice` |
| D6/common changes 6–7, persistence 208 and ADRs 0001/0002: immutable reply before deciding record; no work before deciding ACK; unknown is neither rollback nor success; reopen/read outside the old scope, no redispatch | `recordReply`, `decide`, `finish`; `decide` owns the witness for `pendingChange`, and storage/recovery ports own the fence and authoritative reopen. Part publication and cleanup are outside this ticket. | `starts exactly one change after the ordered confirmation and deciding acknowledgements`; `reopens and reads after %s loses its acknowledgement, without applying again`; `does not claim an unknown write rolled back when reopening is unavailable`; `does not apply when the deciding write is known to have failed` |
| D3/D6 and native scopes: cancellation before decision prevents dispatch; after deciding ACK dispatch outside profile order without the chat signal, even if view readback fails | `confirmNew`, `decide`, `finish` | `does not write the confirmation after an affirmative reply and late turn abort during approval`; `does not dispatch a deciding write if the caller stops after the confirmation acknowledgement`; `dispatches acknowledged work outside the profile order even after the caller turn ends` |
| D3/common changes 1 and 2322–2333: exact resume and already-applied skip the question; `applied` is started, not readiness; only the processing view and declared confirmation fields are returned, no panel delivery | `resume`, `answer`, `createProcessingAdmission` | `resumes an exact unfinished %s without another question or confirmation`; `does nothing when the requested state is already applied`; `starts exactly one change after the ordered confirmation and deciding acknowledgements` |

Native request and error shapes were checked against the installed DSH 0.3.0-rc.4 user-questions and approval documentation/source. Tests use controlled native services and the existing profile queue. Ticket 12 owns wire framing; later composition owns live registration, eligibility-based disclosure production, native persistence and worker handoff. No positive live install or real-model chat was run; the parent specification records the prerequisite that is missing.

| Additional failure boundary | Code | Test |
| --- | --- | --- |
| Question or write cancellation at every admission handoff preserves state | `bindProcessingInteraction.ask`, `confirmNew`, `finish`, `recordReply`, `resume` | `does not reach the native question provider for a cancelled turn`; `does not persist consent after cancellation %s`; `does not save a new install choice when cancellation occurred after recording the refusal`; `does not resume when the caller cancels during the ordered proof of prior authorization` |
| Confirmations are tied to the actual session and clock at receipt, not DSH permission time | `confirmNew` | `cannot record a question without a caller session`; `records the real answer receipt time before DSH permission is requested` |
| Unknown install-choice ACK also requires reopen, and stale resumption still refuses | `recordReply`, `finish`, `resume` | `reopens after losing acknowledgement of the install choice and does not report refusal saved`; `does not resume when ordered evidence changed` |

Group 1 review: ST07-WIRE deferred to 12, the existing owner of the native frame. Moving the null fields without that seam would change the current admission return and its fixtures without verifying the final bridge. Admission, confirmation ordering and outcome semantics are unchanged.
