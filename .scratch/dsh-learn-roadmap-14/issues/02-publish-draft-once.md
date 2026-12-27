# 02: Publish a course draft once

**What to build:** A valid create request with a trusted repeat identity yields exactly one durable draft that the agent can find, correctly linked to its chat; interruptions never show an incomplete course.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Contract states: absent → `draft`, `main`, `additional`, `needsOwnConversation`; public library stays `active` only.

## Inputs

- [Spec D2, D4](../spec.md#d2-draft-creation-identity-and-conversation-links), 56–60, 70–75, 89–97; [Task Data and Contract](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#data), 104–125, 135–145, 161.
- [Create contract](../../../docs/contracts/creation-course.md#learn_course_writecreate), 330–354; [course states](../../../docs/business-logic/course-structure.md#состояния-курса), 458–491; [TEACH-47/68/69](../../../docs/business-logic/teacher-help.md#беседы-курса), 124–144; [write order, orphan proof and startup](../../../docs/contracts/entities/persistence.md#курс-и-план), 148–165, 243–259, 279–302.
- Code inputs: `host/authoring/storage/course-agent-records.ts:60–132,231–245`, `host/authoring/storage/course-conversation-links.ts:14–70,93–170`, `host/authoring/storage/course-publication.ts:18–45`, `host/library/storage/course-record.ts:11–46,64–100`, `host/library/storage/authored-course-draft.ts:12–62`, `host/authoring/storage/publication-inventory.ts:17–55`, `host/storage/startup-recovery.ts:46–85`, `host/library/service.ts:57–69`.

## Expected changes and tests

- Forecast `host/authoring/service/create-course-draft.ts`, `host/authoring/storage/course-draft-writes.ts`, `host/authoring/storage/course-conversation-links.ts`, `host/authoring/storage/recover-unpublished-drafts.ts`. Reuse the guarded writer, existing profile main-role order and typed snapshot; offer a bounded startup candidate/recheck for 07 to wire. Do not mount placeholder tools or change the authored sample publication.
- `tests/integration/course-draft-publication.test.ts`: one temporary native store normal create and authoritative agent/panel readback; use the existing typed store/failure fixture for interruption-at-each-write, reopen and competing calls. Failures change `create-course-draft.ts` or `course-draft-writes.ts`; wrong leftover removal changes `recover-unpublished-drafts.ts`. Estimate: 17–26 KB of documents, 8 code inputs; 260–340 lines across 5–6 files.

## Acceptance criteria

- [ ] Under the shared profile order, find an already confirmed `creationKey` before writes; repeat returns the same draft and equal titles with different trusted identities are allowed. No expiry, auto-deletion or `active` → `draft` transition.
- [ ] Save an empty `learner_profiles` record and `conversation_links` before deciding `courses`: `draft`, number 0, null preferences/rules. No course is visible before acknowledgement; after it agent list includes it and existing library excludes it. No draft event.
- [ ] A free chat becomes `main`; if another non-deleting course (including a draft) holds it, link as `additional` with no new main and report `needsOwnConversation`. Creation and explicit linking cannot race into two mains; no chat is opened, switched or relinked implicitly.
- [ ] A failure known to precede acknowledgement cannot publish a draft; unknown deciding outcome is not absence, success or permission to retry. Check authoritative reopened state before retrying or cleanup.
- [ ] The startup recovery port proves only owned unpublished creation prerequisites, not arbitrary absent course records, retained installations or live/damaged/unknown work. Recheck exact authority/ownership before removal; preserve profile rows and unrelated records. Defer ambiguous cases.
