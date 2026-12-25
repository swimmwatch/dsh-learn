# 15: Classify pinned Python and TypeScript reports (02B)

**What to build:** Turn 02A's bounded report evidence into the normalised server-only outcome for Python and TypeScript. Keep the priority and validation path common so Go can use it without a second parser or outcome layer.

**Blocked by:** Integration of 02A (`b4034a5`), bounded evidence from [02](02-runner-outcomes.md). Does not wait for original 02 to close.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:39,44–46,56` — D6, T1 and criterion 3.
- `docs/contracts/exercises.md:2601–2625,2903–2953` and `docs/contracts/entities/server-only.md:405–436` — outcome priority, pinned phase/source/failure rules and report shape.
- `.scratch/experiments/README.md:18–33` and `docs/research/exercism-test-runners.md:25–42,52–72,106–130` — 21 Python and 25 TypeScript cases. Only read their archived evidence as data; derive fixed expectations from the contract and observed results, not a second invocation of the production parser.
- At 02A, `packages/learn/src/host/practice/model/runner-outcome.ts:1–41`, `packages/learn/src/host/practice/model/runner-report.ts:1–46` and `tests/host/practice/runner-outcome.test.ts:1–134` — existing validation and priority tests.

## Expected changes

- `packages/learn/src/host/practice/model/runner-outcome.ts`, `runner-report.ts`, `python-report.ts`, `typescript-report.ts` (same `model/` directory).
- `tests/host/practice/python-typescript-reports.test.ts`.
- Budget: 5 files, up to 290 changed lines, at most 7 code files read in full.

## Acceptance criteria

- [ ] Return the contract's pinned Python and TypeScript phase, source, solution text and test failure kind, with control codes and container paths removed; exclude scoring, display and attempt logic.
- [ ] Run fixed assertions over all 46 archived cases through the common outcome path. Include compile/load distinction, exception versus wrong answer, early exit and the precedence of limits over a report.
- [ ] Retain 02A's validation and precedence tests. A profile not yet implemented cannot yield a finished verdict; use one bounded-evidence path for ticket 16.

## Comments

- 2026-12-25 UTC — Resolved with `8e5a734` and the TypeScript path-attribution regression: all 46 archived Python and TypeScript cases pass on the shared bounded outcome path. See [final check and reviews](../map.md#group-1-verification-and-review).
