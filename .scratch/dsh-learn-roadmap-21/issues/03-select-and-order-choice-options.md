# 03: Select and order shown options

**What to build:** Calculate which options the learner can see and in what order, respecting a meaningful authored order and ensuring the displayed exercise has a valid success criterion. No draft or variant is created by calculating the list.

**Blocked by:** None (group 1; apply the shared [pre-dispatch path check](../map.md#independent-group-write-sets)).

**Status:** ready-for-agent

## Inputs and boards

- [Spec C](../spec.md#L54-L56), [ChoiceForm](../../../docs/contracts/entities/practice.md#L130-L140), [per-part cardinality](../../../docs/contracts/entities/practice.md#L72-L80), [variant and shown order](../../../docs/contracts/entities/practice.md#L885-L923) and [CHOICE-10/15/16](../../../docs/business-logic/exercises.md#L181-L188).
- No owned screen. S5/S6 [normal and retained states](../map.md#design-evidence) consume a list only after publication by 04; issuance and retention are not properties of the pure function.

## Expected file writes

- `packages/learn/src/host/practice/model/choice-variant.ts`
- `tests/host/practice/choice-variant.test.ts`

The model receives the authored IDs, private key, count/rule and explicit randomness input. No record ID, time, seed store, shared schema, service, network or imports from 01/02.

## Acceptance criteria

- [ ] All authored options are available by default; a configured subset has the declared size without duplicate or foreign IDs. Impossible configurations are not treated as valid lists.
- [ ] Shown choices include exactly one correct option for single choice and at least one for multiple choice. A per-part subset has exactly `maxPoints / pointsPerPart` correct options.
- [ ] Fixed order preserves authored relative order; when shuffling, the chosen display order does not encode correctness or the author order. The only output is the ordered list of shown IDs.

## Evidence

Use the existing [direct Host model seam](../../../tests/host/practice/python-typescript-reports.test.ts#L4-L6) with deterministic input to witness count, inclusion, fixed/shuffled ordering and invalid configuration. Test the owned selection rule, not the platform RNG or persistence. Status: planned, not run.
