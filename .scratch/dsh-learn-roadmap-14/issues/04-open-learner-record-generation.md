# 04: Open the new learner-record generation safely

**What to build:** An existing profile can open in the new generation without losing its compatible records, and the two new learner singletons are strictly classified as profile data, not course-owned data.

**Blocked by:** [01](01-guard-generation-promotion.md).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Contract states: missing, readable, damaged, newer; known previous and current generations. No panel data shapes.

## Inputs

- [Spec D4 and tooling handoff](../spec.md#d4-existing-storage-and-recovery-boundaries), 70–75, 93–98; [Task Data and preparation](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#data), 104–119, 183–186; [generation coordination](../map.md#generation-handoff-with-dsl-87).
- [Learner context and fact shapes](../../../docs/contracts/entities/learner.md#learnercontextrecord), 13–39; [PracticeChoiceRecord](../../../docs/contracts/entities/practice.md#practicechoicerecord), 1414–1428; [generation, strict record shapes and preserved rows](../../../docs/contracts/entities/persistence.md#storestaterecord), 43–68, 81–109, 111–142.
- Code inputs: `host/storage/native-domain.ts:22–44`, `host/storage/record-formats.ts:18–21,39–81`, `host/storage/generation-history.ts:67–100`, `host/storage/set-aside-record.ts:10–31`, `host/storage/record-envelope.ts:53–92`, `host/authoring/storage/publication-inventory.ts:17–55`, `host/authoring/storage/course-deletion-inventory.ts:29–63,255–307`; `tests/tooling/storage-generation.test.ts:33–110` read-only until coordinated.

## Expected changes and tests

- `host/storage/native-domain.ts`, `host/storage/record-formats.ts`, `host/storage/generation-history.ts`, `host/storage/set-aside-record.ts` (strict representation and backward read only), `host/authoring/storage/learner-context-record.ts`, `host/practice/storage/practice-choice-record.ts`. Include correct profile key/owner classification and version any changed preservation shape here. Existing inventories must not mistake the new profile rows or their preserves for course-owned rows. Keep 01's prior-inventory path; do not broaden its deletion proof.
- `tests/integration/storage-generation.test.ts`: one normal temporary mounted profile promotion/admission and readback using the existing seam, with substitute/fixture coverage for unproved generation and misclassified rows. Fix `generation-history.ts`/`native-domain.ts` for the live inventory, the owning record file for shape or owner failures, and `set-aside-record.ts` for older preservation reads. Run the existing generation tooling check. Any narrow tooling compatibility/digest-data edit needs Dot's prior coordination with DSL-87; not a planned rewrite. Estimate: 13–21 KB of documents, 8 code inputs; 230–315 lines across 6–7 files plus any coordinated tooling data append.

## Acceptance criteria

- [ ] Re-read the integrated main inventory and append only the next unclaimed generation (9 on the planning base), with both new profile-owned records and any required preservation representation in that row. No prior row, digest, fence meaning or native domain version is changed.
- [ ] Dated singleton shapes and keys are strict and read without coercion. Missing, damaged and newer values remain distinct. Profile-owned rows and their preserved originals do not authorize a course deletion and are not removed by one.
- [ ] Older readable records and preservation variants remain readable without a bulk rewrite. A new preservation representation has the necessary version/read compatibility, not a changed historical shape.
- [ ] An authorized prior promotion uses 01's proof before stamping; unknown, ambiguous or incomplete outcomes do not promote or clean up. Existing live shape/inventory and published-history tooling both pass with their original guarantees.
