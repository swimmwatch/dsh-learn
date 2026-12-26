# 04: Preserve a damaged interrupted change before clearing its key

**What to build:** Complete numbered recovery for a damaged change that demonstrably never took effect. Preserve its exact raw value with a known course owner and remove the source key only after the preservation write is acknowledged.

**Blocked by:** [02](02-clear-interrupted-change.md).

**Status:** ready-for-agent

**Kind:** Implementation, D5/T4 (COURSE-91, 101, 103; adaptation 21).

**Inputs:** [Spec D5](../spec.md#implementation-decisions), line 38; [SetAsideRecord](../../../docs/contracts/entities/persistence.md#setasiderecord), lines 110–142; [step 2](../../../docs/contracts/entities/persistence.md#старт-с-нечитаемой-записью), lines 291–300. Code: [existing preservation](../../../packages/learn/src/host/storage/set-aside-record.ts), lines 13–40 and 53–65; [inventory versioning](../../../packages/learn/src/host/storage/generation-history.ts), lines 1–25 (extend current inventory after 01; do not overwrite published history); 02's change recovery entry point.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/authoring/storage/recover-course-changes.ts`, `H/storage/set-aside-record.ts`, `H/storage/native-domain.ts` and `H/storage/generation-history.ts` if preservation changes the supported stored kind, `I/recover-course-changes.test.ts`, this record. Estimate: at most 6 files, 195–260 changed lines, up to 7 full code reads.

- [ ] Damage at a known key above the deciding number results in an exact, readable preserved envelope associated with the owning course, before source deletion; unknown ownership, a newer target or an unreadable deciding record never takes this path.
- [ ] Failed or uncertain preservation does not delete the source. If termination leaves acknowledged preservation but the source row is still present, a fresh pass resolves safely without mistaking any preserved copy for a competing change or losing the original.
- [ ] Preserve the existing last-place contract and older preserved rows; apply the existing envelope/generation rules for newly supported preservation, without a broad replacement permission.
