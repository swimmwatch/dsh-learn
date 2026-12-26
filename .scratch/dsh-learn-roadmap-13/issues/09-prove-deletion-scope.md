# 09: Prove deletion scope before asking

**What to build:** Establish which course records, files, related work and conversation actions are eligible before the learner is asked to delete anything, and give the caller a basis it can recheck after the answer.

**Blocked by:** 03 — Store course links, overrides and answers (classified inventory including the new tables).

**Status:** ready-for-agent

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

Plan only; no implementation started.
