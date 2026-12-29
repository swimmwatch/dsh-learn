# 03: Continue material answers natively

**What to build:** Continue a long saved-material answer in the originating authorized chat through the existing material `more` route, and remove the last remnants of the retired DSL-48 disclosure gate.

**Blocked by:** 01.

**Status:** ready-for-agent

**Scope:** D1, US-07/09, T1; MAT-96/133/138. Uses the normal page producer from 01. No new tool or cursor kind.

**Screen/state IDs and boards:** None. Chat-only material frame, terminal frame, stale, wrong-conversation/route and unsettled transcript; no boards.

## Inputs

- [Spec D1/T1](../spec.md#d1-native-read-and-search-without-a-second-provider-gate) 56–79, 218–229; [material text](../../../docs/contracts/creation-materials.md#learn_material_readtext) 319–352; [native framing](../../../docs/contracts/tools.md#размер-ответа-и-продолжение) 121–149; [remove only the old gate](../../dsh-learn-roadmap/issues/47-course-knowledge-base.md#facts-from-the-project) 205–216.
- [Current continuation](../../../packages/learn/src/host/materials/tools/material-continuation.ts#L8-L31) 8–31; [binding](../../../packages/learn/src/host/materials/index.ts#L117-L128) 117–128; [page framing/anchor](../../../packages/learn/src/host/materials/tools/material-recipient.ts#L114-L142) 114–142; [cursor and replay](../../../packages/learn/src/host/library/tools/course-answer-cursor.ts#L3-L19) 3–19, 38–65 and [answer owner](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L292-L337) 292–337, 355–390.
- [Obsolete policy](../../../packages/learn/src/host/materials/service/authorize-material-output.ts#L9-L54) 9–54; [evidence types](../../../packages/learn/src/host/materials/service/material-ports.ts#L73) 73–83; [material refusal](../../../packages/learn/src/host/library/tools/course-tool-error.ts#L286-L297) 286–297; [registered route](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L308-L324) 308–324.
- [Continuation tests](../../../tests/host/materials/material-continuation.test.ts#L118-L225) 118–225; [native replay and unsettled transcript](../../../tests/integration/material-chat-workflow.test.ts#L943-L1115) 943–1115.

## Expected files

- Behavior: [continuation handler](../../../packages/learn/src/host/materials/tools/material-continuation.ts), [cursor](../../../packages/learn/src/host/library/tools/course-answer-cursor.ts), [answer owner](../../../packages/learn/src/host/library/tools/course-tool-answer.ts), [material binding](../../../packages/learn/src/host/materials/index.ts), [continuation unit tests](../../../tests/host/materials/material-continuation.test.ts), [native chat tests](../../../tests/integration/material-chat-workflow.test.ts).
- Mechanical retirement only: remove [authorize-material-output](../../../packages/learn/src/host/materials/service/authorize-material-output.ts), strip its references from [text framing](../../../packages/learn/src/host/materials/tools/material-recipient.ts) and [material ports](../../../packages/learn/src/host/materials/service/material-ports.ts), drop the isolated material error mapping in [course tool errors](../../../packages/learn/src/host/library/tools/course-tool-error.ts), and update the outdated registration help in [tool registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts). These edits belong together to remove the last caller without leaving a compatibility policy. No changes to open-work error/consent, unrelated tools or persistency.
- Estimate: 6 behavior files, about 200–260 behavior/test lines; mechanically deleted gate/types/fixtures and help edits account for the additional paths. Do not widen a shared adapter during cleanup.

## Acceptance criteria

- [ ] The same live admitted chat can replay a real oversized material result in order, within the original expiry, with no synthetic recipient injection or material `consent-required` refusal.
- [ ] Keep the stored owner course, transcript fence, cancellation, route and same-conversation checks. `learn_course_read:more`, foreign chats and expired or invalid cursors cannot read a material frame, and the original valid cursor still works. Ordinary course answers are unchanged.
- [ ] Remove the fingerprint, `authorizeMaterialOutput`, remaining evidence types/arguments, special material error and proof-specific tests. No replacement proof, approval, transport, permission or record migration. Preserve legacy gap decoding and all independent refusal cases.

**Smallest check:** existing cursor/framing cases and the existing native chat oversized/settlement scenarios, with identical answer content and negative paths but no proof stub. Do not duplicate the page-read suite or test provider behavior.
