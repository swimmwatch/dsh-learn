# 03: Store course links, overrides and answers

**What to build:** Preserve and classify the new user-owned course facts through the existing native store so future or damaged rows do not turn into unowned cleanup candidates or invisible defaults.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None. Stored authority, not a panel state; [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D4 and D6](../spec.md#d6-durable-deletion-damaged-course-basis-and-recovery), lines 63–66, 75–80; [Task Data and Preparation](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#data), lines 90–103, 175–177.
- [Store state and classification](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 42–108; [link record](../../../docs/contracts/entities/course.md#conversationlinkrecord), lines 277–295; [learner profile and preferences](../../../docs/contracts/entities/learner.md#learnerprofilerecord), lines 41–90; [confirmation record and answer](../../../docs/contracts/entities/changes.md#confirmationrecord), lines 123–188; [refusal and damaged authority](../../../docs/adr/0001-course-storage-and-recovery.md#решение-об-удалении-курса), lines 13–17.
- Code inputs: `host/storage/native-domain.ts:22–38`, `generation-history.ts:3–65` and `record-formats.ts:13–39` in the same folder; `host/storage/record-writer.ts:33–67`, `host/authoring/storage/publication-inventory.ts:13–38` and `host/library/storage/course-record.ts:24–57`.

## Expected changes and tests

- Own `host/storage/native-domain.ts`, `host/storage/record-formats.ts`, `host/storage/generation-history.ts` and `host/authoring/storage/publication-inventory.ts`. Feature parsing/binding is forecast at `host/authoring/storage/course-agent-records.ts`. Keep each row's type/schema and owner validation there or at its existing narrow feature owner; no new generic record machinery.
- `tests/integration/course-agent-records.test.ts`: one temporary native store round-trip at the existing adapter; controlled corrupted, newer and misowned fixtures through the classified reader. Failures change `course-agent-records.ts`, `publication-inventory.ts` or `record-formats.ts` according to whether the failure is row shape, inventory or slot. Extend the existing `tests/tooling/storage-generation.test.ts` only as needed; a missing generation/table match changes `generation-history.ts` or `native-domain.ts`.
- Estimate: 25–33 KB of documents, 6–8 code inputs; 280–350 lines across about 6–7 files including tests and the small native declarations. Reuse scoped primitives and the existing coverage gate rather than duplicate it.

## Acceptance criteria

- [ ] The native store strictly recognizes `conversation_links`, `learner_profiles` with the contracted profile shape and `ownPreferences`, and `confirmations` with the approved damaged-deletion evidence distinguished from ordinary answers. Preserve unknown or damaged rows; never deduce a course owner from a table name or arbitrary native key.
- [ ] These rows appear in the existing classified inventory and known-layout mutation guard as appropriately course- or profile-scoped. Published generation rows stay unchanged; append the next row from the actual integration base and keep existing file placements/retention guarantees.
- [ ] Verified course links, preference overrides, ordinary refusal/consent and damaged authority round-trip via the native composition seam. An unverifiable or future row stays unmodified and carries its classification; recognized confirmation shape alone does not grant deletion authority.

## Comments

Plan only; no implementation started.
