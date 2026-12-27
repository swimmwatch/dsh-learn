# 02: Expose canonical Reading record shapes

**What to build:** Make the actual schemas for Reading's keyed records available to the verifier, alongside the existing preservation input, without changing how any stored record is accepted or recovered.

**Blocked by:** [01 — Pin the comparable baseline](01-pin-test-cost-baseline.md).

**Status:** ready-for-agent

**Designs:** No screen group, state IDs, board paths or board details ([spec](../spec.md#prd-and-screen-traceability), lines 65–70).

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 17–22, 34–35, 44–50 and 72–75; [old collector](../../../tests/tooling/storage-generation.test.ts), lines 16–59 and 72–89.
- Reading owners: [last-place record](../../../packages/learn/src/host/reading/storage/last-place-record.ts), lines 5–20; [composition](../../../packages/learn/src/host/reading/storage/composition-record.ts), lines 5–51; [step content](../../../packages/learn/src/host/reading/storage/step-content-record.ts), lines 7–36 and 38–57; [course file record](../../../packages/learn/src/host/reading/storage/course-file-record.ts), lines 5–51.
- [Preservation](../../../packages/learn/src/host/storage/set-aside-record.ts), lines 10–31; [record classification](../../../packages/learn/src/host/storage/record-envelope.ts), lines 17–30 and 38–69; [safe recovery](../../../docs/adr/0001-course-storage-and-recovery.md), lines 7–9 and 19–23.

## Expected changes and verification seam

- Internal exposure only in `last-place-record.ts`, `composition-record.ts`, `step-content-record.ts` and `course-file-record.ts` in Reading storage, using the same schema exposure convention as 03. Reuse `setAsideV2` as published; do not change its schema, the central gate, production readers, public exports or history.
- Verify through the current generation tooling test and the existing affected Reading/parser witnesses if an exposure touches parser wiring. Reuse an applicable gate receipt. The Reading owner that maps a record to its canonical schema is the file at risk; no extra default tests for the handoff.

## Acceptance criteria

- [ ] Every Reading parser counted by the old gate has an unambiguous canonical schema input for the verifier. It is the same definition used by that parser, not a parallel declaration. Document the existing shared preservation input in the handoff.
- [ ] Fields, nested variants, keyed checks, strict parsing, explicit compatibility and preservation behavior stay unchanged. Account for parser checks outside the shape representation and name their existing witnesses.
- [ ] The focused existing generation test retains its original digest and inventory at the unchanged pin. Record the canonical source and its old parser correspondence for 06 without adding a permanent second gate or history.
