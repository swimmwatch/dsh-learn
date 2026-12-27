# 09: Prove deletion scope before asking

**What to build:** Establish which course records, files, related work and conversation actions are eligible before the learner is asked to delete anything, and give the caller a basis it can recheck after the answer.

**Blocked by:** 03 — Store course links, overrides and answers (classified inventory including the new tables).

**Status:** resolved

**Screens, state IDs, snapshots:** None. Readable, damaged-known, newer/unknown and pending are storage or native question conditions. [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D5–D6 and T4](../spec.md#d5-deletion-admission-exact-answer-and-recheck), lines 68–80, 95; [Task deletion and preparation](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#data), lines 90–103, 113–127, 174–184.
- [Generation and damaged exception](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 42–108; [deletion operation](../../../docs/contracts/creation-course.md#learn_discardcourse), lines 3983–4025; [preview](../../../docs/contracts/entities/changes.md#deletionpreview), lines 951–967; [owned vs kept](../../../docs/business-logic/course-structure.md#удаление-курса), lines 493–530; [ADR deletion decision](../../../docs/adr/0001-course-storage-and-recovery.md#решение-об-удалении-курса), lines 13–17.
- Code inputs: `host/authoring/storage/publication-inventory.ts:13–38`, `host/storage/generation-fence.ts:19–52`, `host/storage/course-file-names.ts:3–20`, `host/storage/verified-course-file.ts`, `host/storage/owned-directory-chain.ts`, and `host/reading/storage/course-leftover-inventory.ts`. Use their actual path/ownership evidence; creation-time body classification by itself is not file ownership proof.

## Expected changes and tests

- `host/authoring/storage/course-deletion-inventory.ts` and `host/authoring/service/preview-course-deletion.ts` own immutable proof and derived preview, using typed inputs from classification, files and conversation metadata. The 03 inventory remains the single table/key classification owner; no shared generation fence policy is weakened for damaged courses.
- `tests/host/authoring/preview-course-deletion.test.ts` substitutes classified evidence, candidate actions and contents; selection/disclosure failures change `preview-course-deletion.ts`. `tests/integration/course-deletion-inventory.test.ts` covers one normal synthetic owned inventory with file placements; owner mismatch, unreadable/newer rows and unknown evidence use controlled fixtures. Proof failures change `course-deletion-inventory.ts`.
- Estimate: 26–35 KB of documents, 6–8 code inputs; 260–330 lines across about 4 files. This is read-only admission and comparable evidence, not question calling, deciding writes or unlinking.

## Acceptance criteria

- [ ] Unknown generation/layout/ownership or mixed damaged/newer course evidence cannot produce a question, write, partial-deletion plan or promise of cleanup. Distinguish newer vs damaged, unavailable, absent and acknowledged pending (`course-deleting`) per contract.
- [ ] Prove every affected row and managed file as course-owned, including applicable diagnostic/preserved rows, temporary/final/cleanup placements and data added at integration; no assumption by prefix alone. Preserve the profile stamp, shared facts/environments, exported packages, originals and other courses. Evidence survives partial cleanup by allowing verified absent entries, not by accepting surprise ones.
- [ ] Derive title, removed/kept effects, relevant active work, nonrecoverable transfers/spend and available archive candidates from server state. Keep a comparable normal basis with actual `changeNumber` and a separate damaged basis with identity, generation and ownership evidence; never invent a damaged-course number. Both are rechecked by 10.

## Comments

- 2026-12-27 — Group 2 accepted `65888cd310f13ec021047cbf44526a32c9c9c4bf` with proof corrections in `c986bde745ab9646f60610798752f18ed4835998`. Both reviewers closed the major findings: conflicting preserved addresses fail closed, damaged pending requires the exact verified remaining inventory, and reporting an acknowledged ordinary pending deletion is separate from cleanup eligibility. Minor: a future row with an unrecognized slot can be reported as damaged rather than newer; it still cannot produce a question or cleanup proof. No effects were implemented. See [group checks](../map.md#group-2-outcome).

- 2026-12-26 — Implemented read-only proof and preview for review. The ticket stays `ready-for-agent`; question dispatch, writes, archive, removal and recovery are not part of this slice.

| Rule | Owner | Evidence |
| --- | --- | --- |
| Spec D5/T4, generation fence and deletion error table: refuse unknown or incompatible generation, incomplete layout, newer/mixed data or unresolved scope; distinguish unavailable, absent and pending. | `course-deletion-inventory.ts`: generation read, native registry checks and classified outcomes. | `requires known generation and refuses damaged scope with newer, shared or contradictory ownership`; `requires complete classification and never promotes inconsistent or unavailable evidence`; `distinguishes proved damaged authority, known pending, absent and unreadable storage`; `returns an inventory refusal without consulting disclosure or conversation metadata`. |
| COURSE-61/62/64–66, D6, persistence and ADR 0001: prove owned rows and physical slots, retain profile/foreign data and stop on unknown placements or references. | `course-deletion-inventory.ts`: exact classified rows and external references; `course-deletion-files.ts`: retained directories, verified final/staged provenance and cleanup receipts. | `captures one native snapshot of an authored course, managed files and owned rows only`; `keeps damaged known-address rows but requires foreign and opaque file references to be resolved`; `rejects unknown names, foreign metadata, altered bytes and unrelated staging beside a final name`; `checks a known interrupted pair and a retained receipt, without producing either during inspection`. |
| COURSE-67/95–98, D6, persistence and ADR 0001: keep ordinary and damaged authority distinct and accept only exact surviving slots on re-observation; no fabricated change number or deciding effect. | `course-deletion-inventory.ts`: `previewEvidence`, `capture`, `isRemainingDeletionScope`; `preview-course-deletion.ts`: separate bases. | `reads only a matching synthetic already-acknowledged damaged deletion as pending`; `allows absent proved slots but rejects a new or moved placement and replaced evidence`; `discloses damage and irreversibility without inventing a change number or unsupported action`. |
| COURSE-60/63/68–72, D5, deletion and preview contracts: derive disclosure from stored title, owned effects, related work and irreversible consequences; keep history and offer only verified archive candidates, excluding the current chat and marking shared chats. | `preview-course-deletion.ts`: typed context, disclosure and candidate selection. | `derives exact disclosure and archive options without offering the current or unverified chat`; `discloses damage and irreversibility without inventing a change number or unsupported action`. |

- Evidence is local under `.local/task-runs/dsh-learn-roadmap-13/09/` with separate stdout, stderr and status. The missing-implementation reds, reproduced foreign ownership regression the retained-file-metadata regression and intermediate coverage failures are retained. The focused run after the metadata correction (`metadata-green.*`) passed 12 tests and 202/202 branches with the unchanged floor. The first completed full run (`check-final-v2.*`) stopped at declaration emit (TS4058); the storage boundary now names its result type explicitly. No owner paths, real consent, archive or deletion were exercised.
- Composition handoff: export the Reading binding only when 13 wires the same locked profile directory and native generation. 10/11 must recheck the caller, relevance and separately acknowledged authority. A scope, subset match or parsed prior answer alone does not authorize removal; for recovery 11 must account for its separately verified deciding slot. Reading never supplies an unlink callback.

### Group 2 review correction

| Rule | Code | Test |
| --- | --- | --- |
| D5/T4, generation and Persistence 64–68: a foreign preservation envelope cannot hide an independently addressed row; invalid/fractional record versions do not imply a compatible-version requirement. | `preservedAddress` and `rawRowProblem` in `course-deletion-inventory.ts` use the existing preservation table, native keys and strict envelope; unknown/conflicting ownership refuses proof. | `requires known generation and refuses damaged scope with newer, shared or contradictory ownership`; `keeps damaged known-address rows but requires foreign and opaque file references to be resolved`. |
| D6/T5, ADR deletion decision and COURSE-95–98: a damaged marker alone is not pending. Require matching current generation and authority where present, and prove that every remaining row and file was in the deciding basis. Only that marker is excluded from comparison. | `readDamagedDecision` identifies a candidate only; `matchesDamagedDecision` uses `isRemainingDeletionScope` after `capture` produces an exact proof. A mismatch does not offer a fresh preview or any cleanup. | `reads only a matching synthetic already-acknowledged damaged deletion as pending`; `allows absent proved slots but rejects a new or moved placement and replaced evidence`. |
| D5 and deletion error table: under the current generation, readable acknowledged `deleting` still reports `course-deleting` and `lastFailure` when unrelated or newer rows block cleanup. Nothing is written and strict capture cannot be skipped for cleanup. | `readState`, `previewEvidence` and the separate strict `capture` path. | `reports acknowledged normal deletion even when remaining cleanup is unsafe`; `distinguishes proved damaged authority, known pending, absent and unreadable storage`. |

Synthetic file fixtures now register their own temporary-root cleanup. No confirmation, archive, removal or recovery workflow was added.
