# 03: Expose canonical Authoring, Library and Materials record shapes

**What to build:** Make the actual schemas for the remaining feature records available to the verifier without changing their accepted payloads or write, recovery and deletion behavior.

**Blocked by:** [01 — Pin the comparable baseline](01-pin-test-cost-baseline.md).

**Status:** ready-for-agent

**Designs:** No screen group, state IDs, board paths or board details ([spec](../spec.md#prd-and-screen-traceability), lines 65–70).

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 17–22, 34–35, 44–50 and 72–75; [old collector](../../../tests/tooling/storage-generation.test.ts), lines 16–59 and 72–89.
- Authoring: [plan versions](../../../packages/learn/src/host/authoring/storage/plan-version-record.ts), lines 7–66; [course changes](../../../packages/learn/src/host/authoring/storage/course-change-record.ts), lines 7–69; [agent records](../../../packages/learn/src/host/authoring/storage/course-agent-records.ts), lines 36–79, 81–132 and 141–230.
- Library: [courses](../../../packages/learn/src/host/library/storage/course-record.ts), lines 11–87; [diagnostics](../../../packages/learn/src/host/library/storage/diagnostic-record.ts), lines 6–107.
- Materials: [source records](../../../packages/learn/src/host/materials/storage/source-records.ts), lines 8–151 and 162–195. [Record classification](../../../packages/learn/src/host/storage/record-envelope.ts), lines 17–30 and 38–69.

## Expected changes and verification seam

- Internal exposure only in the six feature schema-owner modules linked above, using the same convention as 02. Do not edit Reading, shared preservation, the central gate, public exports or published history. Coordinate the exact hunks with DSL-14 through Dot if its new records touch an owner in this cohort.
- Use the current generation tooling case and existing parser/recovery witnesses for behavior; reuse an applicable gate receipt. The owned feature schema or its parser binding is the file at risk; no new parallel assertions about dependency behavior.

## Acceptance criteria

- [ ] Every Authoring, Library and Materials parser counted by the old collector exposes or already provides the actual canonical definition it uses. Keep the correspondence for 06, without manually restating field types or adding a second list of live shapes to maintain.
- [ ] Existing variants, field optionality, key and owner rules, translations and deletion/preservation behavior are unchanged. Name the existing witnesses for validations outside a shape projection.
- [ ] The focused existing generation test retains the original digest and inventory at the unchanged pin, or at the exact reconciled pin if DSL-14 has already appended a generation. DSL-87 neither creates the generation nor rewrites any published digest.
