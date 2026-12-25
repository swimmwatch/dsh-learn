# 16: Classify pinned Go reports and complete archive coverage (02C)

**What to build:** Add Go to the same bounded and normalised runner outcome path. Complete the three-profile regression suite without inventing results for tests the runner never executed.

**Blocked by:** [15 / 02B](15-python-typescript-reports.md) — the common report path and the Python/TypeScript regression tables; 02A is inherited.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:39,44–46,56` — D6, T1 and criterion 3.
- `docs/contracts/exercises.md:2601–2625,2903–2953` and `docs/contracts/entities/server-only.md:405–436` — priority and pinned Go report rules.
- `.scratch/experiments/README.md:18–33` and `docs/research/exercism-test-runners.md:25–42,73–105` — the 33 Go cases. Test from the case data, not from executing archived solutions, and reuse 15's normaliser and fixture convention.
- At 02A, `packages/learn/src/host/practice/model/runner-outcome.ts:1–41`, `packages/learn/src/host/practice/model/runner-report.ts:1–46` and `tests/host/practice/runner-outcome.test.ts:1–134` — baseline to compare with the merged 15 changes before editing.

## Expected changes

- `packages/learn/src/host/practice/model/runner-outcome.ts`, `runner-report.ts`, `go-report.ts` (same `model/` directory).
- `tests/host/practice/go-runner-reports.test.ts`.
- Budget: 4 files, up to 275 changed lines, at most 8 code files read in full.

## Acceptance criteria

- [ ] Classify the pinned Go report's phase, source, solution text and test failure kind. Cover a build error naming only tests and normalisation of control codes and container paths.
- [ ] After a Go panic, remove not-executed placeholders without synthesising outcomes for missing tests; a confirmed OOM wins over a valid report and a process exit alone is not a verdict.
- [ ] The 33 independently expected Go cases plus 15's 46 cases run together under the same test project and outcome path. Verify all 79, retaining 02A's bounded validation and existing coverage floors; no Docker, learner execution or grading.

## Comments

- 2026-12-25 UTC — Resolved with `969972b`: 33 Go cases plus 46 Python/TypeScript cases pass. Missing tests after panic stay missing, and a valid report cannot override a confirmed limit. See [final check and reviews](../map.md#group-1-verification-and-review).
