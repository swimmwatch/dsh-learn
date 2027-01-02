# 02: Validate and grade choice answers

**What to build:** The Host distinguishes an invalid answer from a valid wrong answer and calculates the same formal result for the same shown choices, without revealing the key or counting an attempt in the grader.

**Blocked by:** None (group 1; apply the shared [pre-dispatch path check](../map.md#independent-group-write-sets)).

**Status:** resolved

## Inputs and boards

- [Spec B](../spec.md#L48-L52), [GradingRule](../../../docs/contracts/entities/practice.md#L34-L80), [shown-key equality](../../../docs/contracts/entities/server-only.md#L96-L123), [answer validation](../../../docs/contracts/exercises.md#L254-L289) and [CHOICE examples](../../../docs/business-logic/exercises.md#L172-L197).
- No owned screen. The result feeds C-13 and S5/S6 feedback only through the gated integration. [Spec testing](../spec.md#L92-L101) keeps Host results and public projection separate.

## Expected file writes

- `packages/learn/src/host/practice/model/choice-grade.ts`
- `tests/host/practice/choice-grade.test.ts`

Use an ordinary pure Host model, with the shown IDs, kind, submitted IDs, private key and declared rule supplied explicitly. No I/O, transport types/decoder changes, persistence, RPC, attempt state, dispatch registry or imports from 01/03.

## Acceptance criteria

- [x] Refuse matching-kind empty input as `answer-empty` and wrong kind, repeated/unshown ID or extra single choice as `answer-format`, with the defined reason/path. A valid wrong answer grades normally.
- [x] For both choice types with `exact`, success equals the correct shown set; points are the maximum or zero, `correctParts` is null, and unshown correct IDs cannot make a valid shown answer wrong.
- [x] For `per-part` multiple choice, A/B correct and C extra: AB scores 2 and succeeds; A scores 1 without success; AC scores 0 with 1 of 2 and «верно 1 из 2, есть лишний вариант»; ABC scores 0 with 2 of 2. Feedback identifies no correct option, position or extra ID. The result is order-independent.
- [x] At zero maximum the valid exact answer succeeds and the wrong one does not. Text is explanatory only; valid formal outcomes map to `correct`, `partial` or `incorrect` by the agreed result semantics, not by a client-side guess.

## Evidence

Follow the [direct Host model precedent](../../../tests/host/practice/python-typescript-reports.test.ts#L4-L6). The owned grader test covers single-choice valid/invalid outcomes, every subset of A/B/C for exact and per-part (empty is a refusal), applicable literal reason/path, order, shown subset and zero maximum. Native outcome shape and key non-disclosure are tested at 04/05, not by a mock RPC here.

## Comments

### G1 implementation evidence

| Rule | Owner and witness |
| --- | --- |
| CHOICE-03/04, EX-10–13: kind before empty, size, duplicate and unshown refusal | [Validation](../../../packages/learn/src/host/practice/model/choice-grade.ts#L30-L60), [literal reasons and paths](../../../tests/host/practice/choice-grade.test.ts#L62-L118) and [multiple empty](../../../tests/host/practice/choice-grade.test.ts#L164-L172). |
| CHOICE-06/07/09/11/16: exact shown set, zero maximum and result semantics | [Outcome](../../../packages/learn/src/host/practice/model/choice-grade.ts#L72-L95), [valid single and zero-point cases](../../../tests/host/practice/choice-grade.test.ts#L26-L60) and [exact subsets](../../../tests/host/practice/choice-grade.test.ts#L120-L162). |
| CHOICE-08/14/17: part scoring, extra choice, no option IDs in feedback | [Part scoring](../../../packages/learn/src/host/practice/model/choice-grade.ts#L78-L95), [part cases, order and shown subset](../../../tests/host/practice/choice-grade.test.ts#L174-L267). |

- `pnpm exec vitest run --project node tests/host/practice/choice-grade.test.ts` on `63cb9ba650ff9a66e1f66d48afcb73c7eb162472`, task base `2cee120d703f77ac6af992dfe1121f66ab0428fc`: 27/27, exit 0. No I/O, attempts, RPC or cross-ticket import.
- Retained `.local/task-runs/dsh-learn-roadmap-21/g1/02/green-final.{meta,stdout,stderr}`. Red runs for missing implementation, validation and per-part (`red-first`, `red-validation`, `red-per-part`) exited 1; corrected ESLint, formatting, Host `tsc`, diff and commit checks exited 0.

### G1 review at `2ad105fb`

- No findings for 02 in either axis. Both reused the matching focused evidence. Standards ran `pnpm exec knip` once for the integrated, intentionally unwired paths: exit 0, with two entry-pattern hints and no unused G1 files.
- Resolved after the [locked group aggregate](../../dsh-learn-roadmap/issues/21-choice-exercises.md#comments) at `f278ca54`: all 27 grading cases passed. Native projection and submission remain gated.
