# 02: Classify archived runner outcomes

**What to build:** Return one normalised, server-only outcome from the bounded report evidence and the pinned language's rules, including when a valid report is superseded by a known limit.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:39,44–46,56` — D6, T1 and criterion 3.
- `docs/contracts/exercises.md:2601–2625,2903–2953` — result types, priority, profile rules; `docs/contracts/entities/server-only.md:405–436` — report shape and server-only fields.
- `.scratch/experiments/README.md:18–33` and `docs/research/exercism-test-runners.md:25–42` — fixture index and cases. Read report fixtures through Vitest as data, not full source inputs. Use independent expected results; do not run the archived Docker script or treat the archive checker as the product parser.

## Expected changes

- `packages/learn/src/host/practice/model/runner-outcome.ts`, `runner-report.ts`, `python-report.ts`, `go-report.ts`, `typescript-report.ts` (all under that `model/` directory).
- `tests/host/practice/runner-outcome.test.ts`.
- Budget: 6 files, up to 290 changed lines, at most 3 code files read in full.

## Acceptance criteria

- [ ] Assert time → stop → OOM → no report → malformed or oversized report → parsed report. Valid Go report after OOM and nonzero or zero exit codes cannot override that order.
- [ ] Assert the contract's phase, source, solution text and test failure kind for the pinned Python, Go and TypeScript cases, including a build error naming only tests and an early process exit.
- [ ] Missing Go tests after panic stay missing, including discarded not-executed placeholders; normalise the report fields, removing control codes and container paths. Test all archived cases with fixed expectations at the runner boundary; do not assert downstream grades or attempts.
