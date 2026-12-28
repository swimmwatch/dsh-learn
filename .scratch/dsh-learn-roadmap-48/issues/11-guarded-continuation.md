# 11: Recheck authorization on stored-text continuation

**What to build:** A stored-text continuation uses the existing answer framing and snapshot lifetime, but it does not reuse an old release decision and cannot be consumed through the ordinary course cursor path.

**Blocked by:** [06](06-guarded-text-pages.md).

**Status:** ready-for-agent

**States/boards:** `more`, valid/expired or wrong-scope cursor, eligible recipient or `consent-required`; no screen/state ID or board.

**Inputs:** [Spec D4](../spec.md#L57), [area boundary](../../../docs/contracts/creation-materials.md#L14-L16), [read continuation](../../../docs/contracts/creation-materials.md#L327-L351), [framing and snapshots](../../../docs/contracts/tools.md#L121-L164); [existing course cursor](../../../packages/learn/src/host/library/tools/course-answer-cursor.ts#L1-L49) and [unguarded path](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L230-L278).

**Expected changes:** `packages/learn/src/host/library/tools/{course-answer-cursor,course-tool-answer}.ts`, new `packages/learn/src/host/materials/tools/material-continuation.ts`, new `tests/host/materials/material-continuation.test.ts`. Plan: about 12 KB, 7 code inputs, 220–280 changed lines / 4 files. Do not edit the registry or Host composition.

## Acceptance criteria

- [ ] Reuse existing same-conversation snapshot/lifetime and framed answer limit. Distinguish purpose/scope so an ordinary course `more` cannot emit material fragments, and a cross-chat, expired or wrong-kind cursor cannot replay them.
- [ ] Recheck ticket 06's current-recipient/consent boundary immediately before each material `more`. A previous allowed page cannot permit output after revocation, expired consent or recipient change.
- [ ] On refusal return the exact `consent-required` details with no content in typed answer, rendered text, error or fallback, while an eligible same-snapshot continuation keeps its original order. Existing ordinary course continuation outcomes do not change.

**Verification:** Existing answer/cursor seam and synthetic storage, clock and recipient facts; one independently asserted normal and refused replay. No separate cursor store, network or live model.
