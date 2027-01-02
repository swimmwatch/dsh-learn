# 03: Select and order shown options

**What to build:** Calculate which options the learner can see and in what order, respecting a meaningful authored order and ensuring the displayed exercise has a valid success criterion. No draft or variant is created by calculating the list.

**Blocked by:** None (group 1; apply the shared [pre-dispatch path check](../map.md#independent-group-write-sets)).

**Status:** resolved

## Inputs and boards

- [Spec C](../spec.md#L54-L56), [ChoiceForm](../../../docs/contracts/entities/practice.md#L130-L140), [per-part cardinality](../../../docs/contracts/entities/practice.md#L72-L80), [variant and shown order](../../../docs/contracts/entities/practice.md#L885-L923) and [CHOICE-10/15/16](../../../docs/business-logic/exercises.md#L181-L188).
- No owned screen. S5/S6 [normal and retained states](../map.md#design-evidence) consume a list only after publication by 04; issuance and retention are not properties of the pure function.

## Expected file writes

- `packages/learn/src/host/practice/model/choice-variant.ts`
- `tests/host/practice/choice-variant.test.ts`

The model receives the authored IDs, private key, count/rule and explicit randomness input. No record ID, time, seed store, shared schema, service, network or imports from 01/02.

## Acceptance criteria

- [x] All authored options are available by default; a configured subset has the declared size without duplicate or foreign IDs. Impossible configurations are not treated as valid lists.
- [x] Shown choices include exactly one correct option for single choice and at least one for multiple choice. A per-part subset has exactly `maxPoints / pointsPerPart` correct options.
- [x] Fixed order preserves authored relative order; when shuffling, the chosen display order does not encode correctness or the author order. The only output is the ordered list of shown IDs.

## Evidence

Use the existing [direct Host model seam](../../../tests/host/practice/python-typescript-reports.test.ts#L4-L6) with deterministic input to witness count, inclusion, fixed/shuffled ordering and invalid configuration. Test the owned selection rule, not the platform RNG or persistence.

## Comments

### G1 implementation evidence

| Rule | Owner and witness |
| --- | --- |
| CHOICE-01/05/16: authored list, restricted count and correct-option inclusion | [Selection](../../../packages/learn/src/host/practice/model/choice-variant.ts#L97-L126), [inclusion and count](../../../tests/host/practice/choice-variant.test.ts#L16-L42) and [invalid inputs](../../../tests/host/practice/choice-variant.test.ts#L87-L96). |
| CHOICE-08 and GradingRule: exact per-part quota | [Quota](../../../packages/learn/src/host/practice/model/choice-variant.ts#L45-L55), [part subset](../../../tests/host/practice/choice-variant.test.ts#L44-L55) and [invalid rule](../../../tests/host/practice/choice-variant.test.ts#L96-L113). |
| CHOICE-10/15: fixed vs shuffled order, explicit entropy and IDs only | [Selection order](../../../packages/learn/src/host/practice/model/choice-variant.ts#L115-L126), [order](../../../tests/host/practice/choice-variant.test.ts#L58-L81) and [entropy inputs](../../../tests/host/practice/choice-variant.test.ts#L118-L127). No variant record or I/O. |

- `pnpm exec vitest run --project node --coverage.enabled --coverage.include=packages/learn/src/host/practice/model/choice-variant.ts --coverage.reportsDirectory="$logs/coverage-handoff" tests/host/practice/choice-variant.test.ts` with `logs=.local/task-runs/dsh-learn-roadmap-21/g1-03`, on `9e86611c6675dae301c028d7fdc3eafe73cc4126`, task base `2cee120d703f77ac6af992dfe1121f66ab0428fc`: 28/28, 100% in the owned model, exit 0.
- Retained `.local/task-runs/dsh-learn-roadmap-21/g1/03/coverage-handoff.{head,stdout,stderr,exit}`. Red runs exited 1; corrected ESLint, formatting, type check, scope, diff and commit checks exited 0. First ESLint and formatting checks exited 1 before correction.

### G1 review at `2ad105fb`

- Both axes, major (one underlying defect): a `shownCount` of one or a singleton authored list with default count could reveal the only correct choice. [The authoring contract](../../../docs/contracts/creation-course.md#L2098) requires at least two authored and shown options. The Spec review's direct negative probe exited 1 and returned a singleton in both cases; the original coverage result did not test these boundaries.

### G1 correction at `ca57e447`

- Rejected either path to a singleton shown set. Two exact-choice regressions previously failed, exit 1; the focused corrected run passed 30/30 for 03, with 51/51 branches on the owned model. The impossible per-part quota still has its separate witness with an allowed shown count. See [the common correction receipt](01-render-choice-form.md#g1-corrections-at-9e566db7).
- Both original reviewers closed the major finding on the corrected diff. Applied the Standards follow-up minor as an identifier-only change (`MINIMUM_SHOWN_OPTIONS`, [style rule](../../../docs/ARCHITECTURE.md#L181)); no new review round or repeat of the focused coverage run.

### G1 aggregate build correction

- The first locked `pnpm run check` at `e0804d5015039c7a46e37ff6636dc0523d532f00` exited 1 in the Host Typert build: TS2339 rejected `readonly string[].toSorted()` in the build's type context after typecheck, lint and format passed. Unit/component and offline stand helpers had not run. First logs remain under `.local/task-runs/dsh-learn-roadmap-21/g1/aggregate-first.*`.
- Sort a fresh array copy instead; this keeps the same canonical ID order without mutating authored input. No build config, runtime, gate or interface change.
- Resolved after the [locked group aggregate](../../dsh-learn-roadmap/issues/21-choice-exercises.md#comments) at `f278ca54`: Host build and all 30 variant cases passed. No record or lifecycle introduced.
