# 03: Store course links, overrides and answers

**What to build:** Preserve and classify the new user-owned course facts through the existing native store so future or damaged rows do not turn into unowned cleanup candidates or invisible defaults.

**Blocked by:** None (can start immediately).

**Status:** resolved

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

- [x] The native store strictly recognizes `conversation_links`, `learner_profiles` with the contracted profile shape and `ownPreferences`, and `confirmations` with the approved damaged-deletion evidence distinguished from ordinary answers. Preserve unknown or damaged rows; never deduce a course owner from a table name or arbitrary native key.
- [x] These rows appear in the existing classified inventory and known-layout mutation guard as appropriately course- or profile-scoped. Published generation rows stay unchanged; append the next row from the actual integration base and keep existing file placements/retention guarantees.
- [x] Verified course links, preference overrides, ordinary refusal/consent and damaged authority round-trip via the native composition seam. An unverifiable or future row stays unmodified and carries its classification; recognized confirmation shape alone does not grant deletion authority.

## Comments

- 2026-12-26 — Accepted implementation `a30ca8acad89e141f9677871acef7ee4942edb31`; correction commits `636b69113f69a432cf15afca8ba7ba4b84bb8491` and `094d04fdf67933542036a2046f1b5f32e8c798ef`. Both reviewers closed the ownership findings: valid addresses localize a damaged envelope, conflicting assertions stay fenced, and only contracts that prove a profile scope may use an empty owner. The new tables are generation 6; existing generation rows are unchanged. Classification is not deletion authority. Final group checks are recorded in the [map](../map.md#group-1-outcome).

- 2026-12-26 UTC — Implementer self-check. Base generation 5; appended generation 6 with the three v1 tables. Later confirmation subjects are not implemented in this slice. An unreadable profile envelope is retained and never assigned to a course. Only later tickets may prove deletion scope, make a deciding write or perform cleanup.

| Rule | Code | Test |
| --- | --- | --- |
| Spec D4; Task Data; `ConversationLinkRecord`: retain exact opaque chat identity and link time, not role, availability or messages | `conversationLinkKey`, `parseConversationLinkRecord` | `round-trips scoped course agent records through acknowledged native writes`; `rejects derived link fields and incomplete or surplus learner facts` |
| `LearnerProfileRecord`, `OwnPreferences`, `StudyTime`; D4: keep full course-specific facts, strict nested shape and nullable overrides without filling defaults | `parseLearnerProfileRecord`, `learnerProfileContract` | Native round trip; `rejects derived link fields and incomplete or surplus learner facts` |
| `ConfirmationRecord`/`ConfirmationAnswer`: exact subject and answer, one main decision, only offered archive selections; refusal is not consent | `parseConfirmationRecord`, `validConfirmation` | Native round trip; `does not recognize an unmatched or ambiguous answer as a supported confirmation` |
| D6; ADR 0001; persistence refusal and damaged exception: ordinary record is distinct from approved damaged basis; retain proved identity, generation and row/file evidence without a counterfeit change number | `confirmationContract`, `damagedBasis`, `validDamagedBasis`; no decision or cleanup call | Native round trip; ambiguous-answer test rejects foreign basis, profile stamp, duplicate rows and traversal; classification test rejects a damaged refusal |
| Persistence classification, Task Preparation and cited reader/writer/fence: exact key, envelope and defined identity must agree; preserve damaged/newer rows without substituting defaults, report only metadata, keep unknown owners and profile rows out of course ownership | `isNativeRowKey`, `verifiedAgentRows`, `inspectPublicationInventory` through the existing guarded writer | `preserves future versions and holds misaddressed rows outside course ownership`; native round trip includes the new scopes |
| StoreStateRecord; D6 and Task Preparation: keep old rows/placements/retention, append the live inventory and strict-shape digest, do not bypass the unknown-generation fence | `nativeDomain`, `generationHistory`; existing `createGenerationFence` untouched | `tests/tooling/storage-generation.test.ts`; locked/opened and downgrade cases in `tests/integration/storage-generation.test.ts` |

- 2026-12-26 UTC — The first aggregate run exposed literal registry and generation expectations in `host-service.test.ts` and `diagnostic-projection.test.ts`. Keep the exact table assertion and check generation 5 as incompatible until opened/advanced, 6 as current and 7 as fenced. The full run also timed out in strict-shape discovery under concurrent load. Retain the failure and rerun with fewer local test workers, without changing tests' timeouts, assertions or coverage gates.
- 2026-12-26 UTC — The one-worker rerun passed the test matrix but found five uncovered new branches. The classified-reader and confirmation cases now include the missing slot, an unreadable profile-owned answer, both valid and misowned future confirmation envelopes, and a damaged decision containing its own address. The coverage requirement stays unchanged.

2026-12-26 UTC — Group 1 review corrections. Supersedes the earlier blanket statement about unreadable learner-profile envelopes; a canonical course slot may recover their classification only. No persisted shape, generation row or deletion authority is added.

| Rule | Code | Regression in `course-agent-records.test.ts` |
| --- | --- | --- |
| Persistence 34–36/82–86: recover only exact canonical course scope for an unreadable learner profile or link; contradictions, aliases and opaque keys without corroboration remain unknown. Unknown ownership blocks all courses; known profile ownership does not. No row is rewritten | `course-agent-records.ts`: `courseOwnership`, `agreesWithCourseAddress`; `record-reader.ts`: exact owner grouping consumed by the existing fence | `uses canonical addresses to scope unreadable rows without blocking unrelated courses`; `does not recover a course owner when a damaged envelope contradicts its address`; `preserves future versions and holds misaddressed rows outside course ownership` |
| Persistence 85 and diagnostic boundary: emit only proven native slots, not a malformed raw key or external path | `record-reader.ts`: validate before classifying and project a placeholder to diagnostics; `bindCourseAgentRecords` supplies the native validator | `preserves future versions and holds misaddressed rows outside course ownership` |
| D6, ADR 0001 and Persistence 108: reject a damaged basis that explicitly addresses another course, including encoded course-addressed rows or an out-of-scope file path; acceptance of an opaque key does not establish ownership or permit cleanup | `course-agent-records.ts`: `validDamagedBasis`, `fileEvidence`; `record-formats.ts`: `courseAtNativeKey` | `does not recognize an unmatched or ambiguous answer as a supported confirmation`; native round-trip control |

Group 1 evidence is in `.local/task-runs/dsh-learn-roadmap-13/group-1-fixes/` (stdout, stderr and status separately). The first aggregate stopped on JSDoc and complexity. The second passed all tests but missed four branches. The scoped fixtures now cover malformed write addresses, a contradictory envelope owner, an unreadable payload and an ordinary compact write response without changing any floor or timeout.

2026-12-26 UTC — Targeted recheck corrections; no schema or generation change.

| Rule | Code | Regression |
| --- | --- | --- |
| Persistence 29, 34–36/64–68: an empty owner on an opaque key is profile ownership only where the record contract permits it. Unproved owners in course-only diagnostics or preservation rows still fence unrelated courses, including newer rows | `record-envelope.ts`: `classifyEnvelope`, `allowsProfileOwner`; `course-agent-records.ts`: opt-in for confirmations with `verifyOwner` | `course-agent-records.test.ts`: `round-trips scoped course agent records through acknowledged native writes` checks both course-only tables and the unrelated course fence; `preserves future versions and holds misaddressed rows outside course ownership` preserves the known profile case |
| Persistence 34–36: an invalid owner representation is not a contrary ownership claim. Recover the exact canonical scope only for course-addressed tables without a valid contradictory owner or misaddressed payload | `course-agent-records.ts`: `courseOwnership` checks the same `recordOwnerSchema` used by the envelope | `uses canonical addresses to scope unreadable rows without blocking unrelated courses`; `does not recover a course owner when a damaged envelope contradicts its address` |

The focused red run reproduced both findings. The first focused rerun also found a downgrade fixture using a profile-owned `courses` row as its readable control; the fixture now uses a canonical course slot and owner, preserving its compatible-read and byte-preservation assertions. Receipts are prefixed `recheck-` in the same evidence directory.
