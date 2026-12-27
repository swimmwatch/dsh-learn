# 07: Create a draft from the opening message

**What to build:** In the chosen chat, the mounted `learn_course_write:create` uses the real turn opener and returns the canonical draft, even when Learn receives the same request twice in that turn.

**Blocked by:** [02](02-publish-draft-once.md), [06](06-read-draft-gaps.md).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Contract states: `draft`, `main`, `additional`, `needsOwnConversation`, typed refusal or unknown deciding outcome.

## Inputs

- [Spec D2, D4 and native tests](../spec.md#d2-draft-creation-identity-and-conversation-links), 56–60, 70–73, 93–99; [Task create and evidence](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#contract), 125–126, 141–144, 161–168, 181, 194–195.
- [Operation identity and replay](../../../docs/contracts/conventions.md#операции-агента), 395–405; [create shape and result](../../../docs/contracts/creation-course.md#learn_course_writecreate), 330–354; [tool boundary and framing](../../../docs/contracts/tools.md#форма-входа), 58–83, 143–164; [technical design: native delivery](../../dsh-learn/technical-design.md#43-агентские-возможности-инструменты-скиллы-и-инструкции), 157–180.
- Code inputs: `host/library/tools/course-requests.ts:61–110,167–207`, `host/library/tools/register-course-tools.ts:114–168,189–247,266–306`, `host/library/tools/course-tool-operations.ts:44–90`, `host/library/tools/course-tool-answer.ts:127–163`, `host/authoring/tools/course-deletion-reply.ts:22–36`, `host/index.ts:209–289,295–328`, and the 02/06 ports. Read only the pinned installed declaration/source needed to consume the opening-message fact correctly; do not test DSH's event behavior separately.

## Expected changes and tests

- `host/authoring/tools/course-opening-message.ts`, `host/library/tools/course-requests.ts`, `host/library/tools/register-course-tools.ts`, `host/library/tools/course-tool-operations.ts`, `host/library/tools/course-tool-answer.ts`, `host/index.ts`. Reuse 03's frame/registry, 06's view and 02's draft workflow and startup candidate/recheck. Register the actual adapter, not an RPC or duplicate runner. No new test interface or history body copy.
- `tests/integration/course-agent-create.test.ts` uses the existing mounted tools fixture for one ordinary native create/repeat scenario, with substitutes for missing/mismatched identity, cancelled calls and wire validation. A capture/binding failure changes `course-opening-message.ts`, a validation/framing failure changes the existing tools, and incorrect startup hookup changes `host/index.ts`; do not rerun 02's storage fault matrix. Estimate: 15–24 KB of documents, 8 code inputs; 240–325 lines across 6–7 files.

## Acceptance criteria

- [ ] Closed typed input accepts `kind: create` and a valid 1–200 character title only, not a model-supplied chat/message/key; refuse invalid input before writes and follow the existing live chat/preset authorization.
- [ ] Use the documented `agent/inbox/claimed` fact for the exact current chat and turn, not a call ID, guessed ID or transcript inference. Absent or mismatched identity leaves the store unchanged; no cross-chat reuse or leaked identifiers in evidence.
- [ ] One ordinary mounted scenario repeats the same create in one turn and returns the same draft through the framed result and canonical detail. Preserve `needsOwnConversation`, `missingForPlan`, and the unchanged panel library boundary, without opening another chat.
- [ ] Connect 02's existing scoped recovery to the authorized startup cleanup stage, only after readiness/proof checks. A refusal or unknown result is named using the existing conventions, with no automatic replay or cross-chat cleanup.
