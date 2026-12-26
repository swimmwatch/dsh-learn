# 10: Capture and clean proven startup leftovers

**What to build:** After the ordered recovery stages, capture candidates from the known managed placement before readiness, then run step 6 after readiness using 08. Ownership evidence must survive step 2: a reusable change number alone and an absent current pointer are not proof. Retain anything whose provenance, eligibility or readability is unclear.

**Blocked by:** [08](08-protect-referenced-files.md), [09](09-publish-course-content.md) (needs the authoritative publication path and its live records for capture/race proof).

**Status:** resolved

**Kind:** Implementation, D5/D6/T4 (COURSE-82, 91, 101, 103; adaptations 21/22).

**Inputs:** [Spec D5/D6/T4](../spec.md#implementation-decisions), lines 38–39, 51; [leftovers](../../../docs/contracts/entities/persistence.md#что-считается-остатком), lines 244–262; [startup](../../../docs/contracts/entities/persistence.md#порядок-при-старте), lines 278–300; [fence](../../../packages/learn/src/host/storage/generation-fence.ts), lines 18–42. Read the capture/use and removal contracts in 06/08 and only the managed placement declarations in 01.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/storage/startup-recovery.ts`, `H/reading/storage/course-leftover-inventory.ts`, `H/reading/index.ts`, `H/index.ts`, `I/startup-course-leftovers.test.ts`, this record. Estimate: 6 files, 240–290 changed lines, up to 8 full code reads. Compose only along the 06 handoff; use its existing lifetime and do not duplicate open/close control.

- [x] Capture only proven owned leftovers before first response, including incomplete temporary files and finalized orphans without metadata where ownership is provable. Keep hidden version rows, saved work, unmanaged files and unknown/unreadable evidence; do not treat absent metadata alone as proof.
- [x] Remove in the background through 08 with current eligibility rechecked at deletion. A file newly staged after capture, or a candidate now needed by a concurrent course write, is not removed. Verify before/after queries against the same temporary store, not a duplicated mock scanner.
- [x] Stop or drain background removals at disposal using the same store lifetime. Step 2 and compatible reads retain their behavior. The two-build policy proof and actual process kill matrix remain in 12/13.

## Comments

- 2026-12-26 (UTC) — Startup captures only a readable owned single-link temporary file with no final name, or a same-identity two-link temporary/final pair. The pair is removed final name first; an unpaired final file, collisions, foreign links and unreadable or uncertain evidence are retained. The deletion guard uses fresh generation, ownership, metadata and references in the same course queue; identity and change time are checked again. The same temporary store proves that saved work, retained versions and post-capture files and references survive. Disposal drains background work before the store closes; Step 2 and compatible reads are unchanged.
- Original `9f2d4dea6d0104397eb7b76c23990808be2d35b0`: 266 changed lines in six code/test files, 52 focused tests, 576 node/client + 31 offline, 747/747 branches. The paired-placement regression first failed (exit 1), then passed; the first three full checks exited 2, 1 and 1, then passed (0). Integration was held because separately recapturing a directory could lose the lock-owned ancestor identity. The exact correction `b3f3ec691e66208392f7d493700442a4e92c166e` (116 lines/four files; 53 focused, 579 + 31, 749/749 branches) retains the directory chain and proves ancestor replacement and final removal refusal without unlinking. Net at that point: 364 lines/eight files.
- Final correction `3e05720d8b27f36a8bab40eaa23ea8ad0a9de924` (95 lines/six files, max 69 physical production lines) puts the course existence query in Library and isolates local course, candidate, proof and queued removal failures. Loss of the retained root proof still stops traversal. A failing lookup no longer hides independent candidates; the failed candidate's file remains. Saved focused check: 56/56. Final 10 net excluding 11: 441 lines/11 files, not within the original cumulative write caps. See the [Group 6 outcome](../map.md#group-6-outcome) for read accounting, reviews and fresh aggregate evidence.

Whole-Task correction A — self-check:

| Rule | Code | Test |
| --- | --- | --- |
| D5/D6, Task 60:78,124 and persistence:254–255: capture proven pairs before readiness, with or without matching metadata; do not infer proof for standalone final files | `course-leftover-inventory.ts` captures only managed temporary names with live evidence; `bind-course-leftovers.ts` captures the matching native slot without substituting absence | `host-service.test.ts`: `startup checks captured temporary files against live native references and placement` covers both metadata states, an unproven standalone final name and a post-capture write |
| D6, persistence:254,258,262: verify readable bytes when metadata exists; recheck current native eligibility, references and lock-bound identities under the queue; remove the file before confirming the metadata deletion | `bind-course-leftovers.ts`, `remove-course-leftover.ts`, `course-leftover-inventory.ts`: recheck the captured slot, known generation and reference scan, then verify the same placements at unlink | The same `host-service.test.ts` case substitutes deletion acknowledgement and adds a live reference after capture; existing `course-file-references.test.ts` cases cover retained-directory failure, damaged/missing content, preserved records and history |

No new process-kill experiment. The existing Ticket 13 restart cases remain in the required full check; the substituted handoff checks cover the missing metadata and ownership boundary directly.

Whole-Task Spec recheck correction — interrupted cleanup self-check:

| Rule | Code | Test |
| --- | --- | --- |
| D5/D6 and persistence:254–258: only already authorized cleanup may resume after the final name disappears; ordinary missing or damaged files with metadata are not leftovers | `capture-owned-course-stage.ts` issues a receipt only for a verified pair after the current native gate; `course-cleanup-receipt.ts` binds the directory, file and exact metadata; `owned-leftover-cleanup.ts` and `resume-course-file-cleanup.ts` verify the surviving copy before removing it | `host-service.test.ts`: `resumes only receipted course file cleanup across both interrupted handoffs` substitutes a failed temporary unlink, and keeps missing copies without a receipt |
| D5/D6 and persistence:254,262: remove the names before metadata acknowledgement; retain authorization until acknowledgement; recheck current ownership, generation, references and the captured row before acting | `bind-course-leftovers.ts` uses the existing capture and course queue; `resume-course-file-cleanup.ts` rechecks the fence and the receipt before unlink and retires the receipt only after the native metadata acknowledgement | The same case substitutes metadata deletion failure after both names are gone, checks a changed metadata row and a newly preserved reference, then resumes after the fence permits |
| Persistence StoreStateRecord: new managed locations require a higher append-only generation | `course-file-names.ts`, `generation-history.ts`: generation 4 adds `course-files/<course-id>/<file-id>.cleanup`; the native table and record shapes are unchanged | `storage-generation.test.ts`: existing live-inventory, record-shape and immutable history checks pin the appended generation |

The fixed-size receipt carries only fingerprints. A missing, malformed, replaced or unbound receipt does not license unlinks or deletion of metadata. The recovered step removes only an owned candidate from the startup snapshot; it does not start a later product deletion. The test substitutes call boundaries, not process death or power loss.
