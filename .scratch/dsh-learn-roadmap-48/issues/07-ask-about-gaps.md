# 07: Ask a native question about the shown unread parts

**What to build:** Show the real unread places to the learner and accept only an explicit applicable choice about the shown set. The native question does not hold the write queue; stale or ambiguous replies change nothing.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** resolved

**States/boards:** Chat `continue`, `replace`, `postpone`, `applied`, `no-answer`, `consequences-changed`, `confirmation-unavailable`. No screen/state ID or board.

**Inputs:** [Spec D5](../spec.md#L59) and [scenario 11](../../dsh-learn/prd.md#L443), [gap rules](../../../docs/business-logic/materials.md#L470-L513), [choice contract](../../../docs/contracts/creation-materials.md#L1668-L1710), [applicability](../../../docs/contracts/entities/materials.md#L381-L433), [native answer precedent](../../../packages/learn/src/host/authoring/tools/course-question.ts#L107-L139).

**Expected changes:** New `packages/learn/src/host/materials/service/decide-material-gaps.ts`, new `packages/learn/src/host/materials/model/material-gap-decisions.ts`, new `packages/learn/src/host/materials/tools/material-gap-question.ts`, new `tests/host/materials/decide-material-gaps.test.ts`. Plan: about 19 KB, 7 code inputs, 270–320 changed lines / 4–5 files.

## Acceptance criteria

- [ ] Enforce exactly one bounded set of unique current `gaps` or `materialIds`; expand the latter to all undecided parts without a 200-item truncation. Show every place, reason and remedy and the affected topics.
- [ ] Use the native choices and labels. For wholly unread use «Продолжить без него» only when allowed; never offer it for the only learner material. A closed question/own text is `no-answer` and no native question service gives `confirmation-unavailable`.
- [ ] Recheck caller and shown consequences after waiting outside the write queue; changed parts give `consequences-changed`, and an already-decided gap of the in-force plan still needs a plan change. No stale or ambiguous decision is sent for publication.
- [ ] Expose one applicability rule for the same or wholly contained location, with latest applicable choice. Only `continue` clears the gap gate; replace/postpone keep the specified draft outcomes.

**Verification:** Existing `ctx.userQuestions` substitute and typed snapshot/write seam; verify exact outcomes with two chats and changed places. The real two-record acknowledgement is owned by 13.

## Comments

- 2026-12-28 — Resolved in G2: `b6019592`, corrected at `fecdb0a4` and `9cd02cee`.
  Same reviewers closed mixed-choice consequences and common gap vocabulary/key.
  The Standards duplication heuristic for DSH refusal mapping is retained with the
  note below: extracting it would touch the unrelated course-deletion adapter.

Rule-by-rule self-check at the typed workflow and native question seams. Test names are in [the ticket suite](../../../tests/host/materials/decide-material-gaps.test.ts).

| Rule | Code | Test |
| --- | --- | --- |
| D5; choice input: exactly one selector, nonempty, 200 references or 100 IDs, no duplicates; validate before reading | `selection` and `bounded` in `decide-material-gaps.ts` | `validates selector exclusivity, size and uniqueness before reading` |
| D5; MAT-62–63, MAT-120: resolve only the latest result for an exact addressed or default version in this course; a batch includes every undecided place | `selectedGaps` and `defaultVersion` in `decide-material-gaps.ts`; read port scoped by course | `expands every undecided default-version place without using the explicit reference cap`; `only an exact reference selects the proposed version and no origin is shown`; `does not replace a stale explicit reference or assume an unreadable snapshot is empty` |
| PRD scenario 11; MAT-58, MAT-62, MAT-66, MAT-69: show all real places grouped by cause, remedies, and supplied affected topics and alternatives | `renderGroups` and `renderDetail` in `material-gap-question.ts`; `affectedTopics` is supplied by the owning composition, not inferred from unread text | `asks in the actual chat before entering the course scope and returns only the acknowledged choice`; `expands every undecided default-version place without using the explicit reference cap` |
| MAT-59, MAT-64–65, MAT-68; D5: exact native labels; no skip option for the only learner material if wholly unread; explain why | `preview` in `decide-material-gaps.ts`; `choiceLabel` and `renderDetail` in `material-gap-question.ts` | `asks in the actual chat before entering the course scope and returns only the acknowledged choice`; `uses the wholly unread label only when continuation is permitted` |
| D5; native precedence: closure, own text and ambiguous or mismatched answers cannot publish; unavailable native service is a separate outcome | `answerFor`, `interpret`, `nativeFailure` and `prepareMaterialGapQuestion` in `material-gap-question.ts` | `never publishes on closure, custom text, ambiguous selections or a wrong native question` |
| D5; MAT-63, MAT-121: never lock while waiting; recheck the same caller and consequences under the write scope; never send stale choices for publication | `ask` and `decideMaterialGaps` in `decide-material-gaps.ts` | `rechecks changed places after a second chat decides while the first waits`; `refuses to publish if the caller is no longer current at the deciding read` |
| Choice contract; MAT-121: ask again on repeat and show the prior choice; an already-decided in-force version needs plan change | `selectedGaps` in `decide-material-gaps.ts`; prior-choice text in `renderGroups` in `material-gap-question.ts` | `shows an earlier choice on repeat but sends already-decided in-force versions to plan change` |
| Gap decision applicability; MAT-60–61, MAT-63, MAT-67, MAT-70, MAT-120–121: latest applicable choice for same material/version/gap or wholly contained place; only continue clears the gate, not replace or postpone; unread text is not a source | `applicableGapChoice` and `clearsGapGate` in `material-gap-decisions.ts`; metadata-only question/workflow boundaries | `only the latest applicable answer covers the same place or its fully contained remainder`; `only an exact reference selects the proposed version and no origin is shown` |
| Choice contract: acknowledge the exact shown receipt or return the write outcome; no mutation of the material, plan, or draft, no event or retries here | `GapDecisionScope.publish` and receipt mapping in `decide-material-gaps.ts`; record order, repeat idempotency and recovery belong to 13, replacement action and final tool framing to 19 | `asks in the actual chat before entering the course scope and returns only the acknowledged choice`; `returns an unsettled write outcome without reporting success or retrying` |
| Read and recheck boundaries: reject missing/foreign addresses, unreadable snapshots, removed places and the now-in-force plan instead of using an old preview | `selectedGaps`, `readFailure` and the scoped reread in `decideMaterialGaps` | `refuses missing course, cross-course material and nonexistent version at their own boundaries`; `rechecks lost metadata, removed places and the plan boundary after the answer` |
| Native cancellation, liveness and binding: abort before disclosure or publication, never accept a reply from another question/caller or with an unoffered choice | `callerFailure` and `ask` in `decide-material-gaps.ts`; native abort and answer precedence in `material-gap-question.ts` | `stops cancelled or retired invocations before showing anything`; `an abort while a native answer is pending cannot publish the received choice`; `requires the prepared native selection to match caller, question and offered choice`; `reports loss of the native question channel without taking the course write scope` |
| Unknown bounds and incompatible locator units never prove containment; a received noncurrent default still shows the recorded unknown place and lack of remedy | `contains` in `material-gap-decisions.ts`; `defaultVersion` and `renderGroups` | `requires comparable known places before inheriting a choice by containment`; `uses the newest received version when none is current and describes unknown places honestly` |

| Review correction | Code | Test |
| --- | --- | --- |
| MAT-59/MAT-62/MAT-64/MAT-65: in a mixed question, say which material will not be used and which contributes only read parts; preserve the sole learner-material guard. | `renderDetail` adds a consequence beside the existing title/version using only the existing completeness metadata. `preview` removes the `continue` choice by identity rather than position. | `explains mixed continuation without bypassing the sole learner guard (%s source)` checks the native wording, both labels and the allowed/prohibited publication paths; `uses the wholly unread label only when continuation is permitted`. |
| Standards: do not repeat reference identity, choice tokens or persisted gap ID bounds; keep the public `./types` declaration graph inside the existing archive. | The already packed `shared/material-gap-reasons.ts` owns `GapRef`, its key and the choice tokens; `recordGapId` is shared by the strict record schemas without schema or digest changes. `MATERIAL_GAP_REASONS` was already canonical; the native card maps tokens to labels. The 200/100 selector limits remain request-only, not limits on a persisted expanded set. | `validates selector exclusivity, size and uniqueness before reading`; `expands every undecided default-version place without using the explicit reference cap`; `protects an occupied gap slot with $reason`; storage generation/fingerprint tests; the packed consumer test refuses an invalid `GapChoice` and a `GapRef` without a result number. |
| Retain native question parsers separately in this correction. | Gap questions accept exactly one ID and one offered choice; deletion accepts a main answer plus a separate multi-select archive answer and has distinct approval/binding semantics. Extracting only the native refusal codes would require a new cross-feature owner and edits to unrelated deletion behavior; the adapters remain independent. | `never publishes on closure, custom text, ambiguous selections or a wrong native question`; existing `course-question.test.ts` keeps deletion and archive behavior at its own seam. |
