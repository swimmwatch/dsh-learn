# 05: Preserve unreadable profile data before replacing it

**What to build:** When the learner explicitly replaces a known damaged profile value, save the old record before the new value and keep any unproved data unchanged.

**Blocked by:** [04](04-open-learner-record-generation.md).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Observable outcomes: known damage preserved and replaced; missing, newer, unknown or unconfirmed remain distinct.

## Inputs

- [Spec D1, D4](../spec.md#d4-existing-storage-and-recovery-boundaries), 50–54, 70–75, 95–96; [Task preparation](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#decided-by-dot), 185–186, 194.
- [Persistence: unreadable and set aside](../../../docs/contracts/entities/persistence.md#запись-поверх-нечитаемой), 81–109, 111–142; [Task 54 handoff](../../dsh-learn-roadmap-54/map.md#adaptation-register), 55–72; [Architecture: native write scopes](../../../docs/ARCHITECTURE.md#native-write-scopes), 168–172; [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление), 5–11.
- Code inputs: `host/storage/record-writer.ts:18–68`, `host/storage/set-aside-record.ts:35–72`, `host/storage/generation-fence.ts:20–48`, `host/storage/store-write-errors.ts:14–60`, `host/storage/record-reader.ts:23–72`, and 04's strict profile contracts.

## Expected changes and tests

- `host/storage/record-writer.ts`, `host/storage/set-aside-record.ts`, `host/storage/generation-fence.ts` only as needed for the narrowly admitted profile scope; optional `host/storage/profile-record-write.ts` only if that responsibility warrants its own file. Reuse the exact owner/key and native acknowledgement, preserve existing course writer interfaces. Do not change 04's shipped record shape or historical evidence. Hand off the admitted read/write boundary to 08 and 09.
- `tests/integration/profile-record-preservation.test.ts`: a normal admitted preserve/replacement through the existing temporary-store seam, then substitutes for cancellation, failure, newer versions and wrong ownership. Fix `record-writer.ts`/the narrowly scoped profile writer for order, outcome and scope; fix `set-aside-record.ts` for byte-equivalent envelope retention. Estimate: 12–19 KB of documents, 7 code inputs; 175–265 lines across 4–5 files.

## Acceptance criteria

- [ ] A known damaged profile record may be replaced only with a fully supplied, valid learner value in an admitted scope. The original envelope is acknowledged in `set_aside_records` before the new record is attempted, with no raw data returned or logged.
- [ ] A newer record, unknown owner/generation, invalid replacement or missing permission does not overwrite or clean anything. A missing record needs no preservation and is not reported as corrupted.
- [ ] Respect cancellation before each write. An earlier acknowledged preserve is not rolled back; an uncertain replacement is not retried before authoritative reread. Preserve the course-scoped writer's existing behavior and refusal boundaries.
