# 07: Ask a native question about the shown unread parts

**What to build:** Show the real unread places to the learner and accept only an explicit applicable choice about the shown set. The native question does not hold the write queue; stale or ambiguous replies change nothing.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** ready-for-agent

**States/boards:** Chat `continue`, `replace`, `postpone`, `applied`, `no-answer`, `consequences-changed`, `confirmation-unavailable`. No screen/state ID or board.

**Inputs:** [Spec D5](../spec.md#L59) and [scenario 11](../../dsh-learn/prd.md#L443), [gap rules](../../../docs/business-logic/materials.md#L470-L513), [choice contract](../../../docs/contracts/creation-materials.md#L1668-L1710), [applicability](../../../docs/contracts/entities/materials.md#L381-L433), [native answer precedent](../../../packages/learn/src/host/authoring/tools/course-question.ts#L107-L139).

**Expected changes:** New `packages/learn/src/host/materials/service/decide-material-gaps.ts`, new `packages/learn/src/host/materials/model/material-gap-decisions.ts`, new `packages/learn/src/host/materials/tools/material-gap-question.ts`, new `tests/host/materials/decide-material-gaps.test.ts`. Plan: about 19 KB, 7 code inputs, 270–320 changed lines / 4–5 files.

## Acceptance criteria

- [ ] Enforce exactly one bounded set of unique current `gaps` or `materialIds`; expand the latter to all undecided parts without a 200-item truncation. Show every place, reason and remedy and the affected topics.
- [ ] Use the native choices and labels. For wholly unread use «Продолжить без него» only when allowed; never offer it for the only learner material. A closed question/own text is `no-answer` and no native question service gives `confirmation-unavailable`.
- [ ] Recheck caller and shown consequences after waiting outside the write queue; changed parts give `consequences-changed`, and an already-decided gap of the in-force plan still needs a plan change. No stale or ambiguous decision is sent for publication.
- [ ] Expose one applicability rule for the same or wholly contained location, with latest applicable choice. Only `continue` clears the gap gate; replace/postpone keep the specified draft outcomes.

**Verification:** Existing `ctx.userQuestions` substitute and typed snapshot/write seam; verify exact outcomes with two chats and changed places. The real two-record acknowledgement is owned by 13.
