# 02: Validate and grade choice answers

**What to build:** The Host distinguishes an invalid answer from a valid wrong answer and calculates the same formal result for the same shown choices, without revealing the key or counting an attempt in the grader.

**Blocked by:** None (group 1; apply the shared [pre-dispatch path check](../map.md#independent-group-write-sets)).

**Status:** ready-for-agent

## Inputs and boards

- [Spec B](../spec.md#L48-L52), [GradingRule](../../../docs/contracts/entities/practice.md#L34-L80), [shown-key equality](../../../docs/contracts/entities/server-only.md#L96-L123), [answer validation](../../../docs/contracts/exercises.md#L254-L289) and [CHOICE examples](../../../docs/business-logic/exercises.md#L172-L197).
- No owned screen. The result feeds C-13 and S5/S6 feedback only through the gated integration. [Spec testing](../spec.md#L92-L101) keeps Host results and public projection separate.

## Expected file writes

- `packages/learn/src/host/practice/model/choice-grade.ts`
- `tests/host/practice/choice-grade.test.ts`

Use an ordinary pure Host model, with the shown IDs, kind, submitted IDs, private key and declared rule supplied explicitly. No I/O, transport types/decoder changes, persistence, RPC, attempt state, dispatch registry or imports from 01/03.

## Acceptance criteria

- [ ] Refuse matching-kind empty input as `answer-empty` and wrong kind, repeated/unshown ID or extra single choice as `answer-format`, with the defined reason/path. A valid wrong answer grades normally.
- [ ] For both choice types with `exact`, success equals the correct shown set; points are the maximum or zero, `correctParts` is null, and unshown correct IDs cannot make a valid shown answer wrong.
- [ ] For `per-part` multiple choice, A/B correct and C extra: AB scores 2 and succeeds; A scores 1 without success; AC scores 0 with 1 of 2 and «верно 1 из 2, есть лишний вариант»; ABC scores 0 with 2 of 2. Feedback identifies no correct option, position or extra ID. The result is order-independent.
- [ ] At zero maximum the valid exact answer succeeds and the wrong one does not. Text is explanatory only; valid formal outcomes map to `correct`, `partial` or `incorrect` by the agreed result semantics, not by a client-side guess.

## Evidence

Follow the [direct Host model precedent](../../../tests/host/practice/python-typescript-reports.test.ts#L4-L6). The owned grader test covers single-choice valid/invalid outcomes, every subset of A/B/C for exact and per-part (empty is a refusal), applicable literal reason/path, order, shown subset and zero maximum. Native outcome shape and key non-disclosure are tested at 04/05, not by a mock RPC here. Status: planned, not run.
