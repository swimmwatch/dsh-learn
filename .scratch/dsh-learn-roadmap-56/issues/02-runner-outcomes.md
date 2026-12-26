# 02: Classify archived runner outcomes

**What to build:** Return one normalised, server-only outcome from the bounded report evidence and the pinned language's rules, including when a valid report is superseded by a known limit.

**Blocked by:** None (can start immediately).

**Status:** resolved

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

## Measured continuation

This file retains the original acceptance criteria and planned write set for comparison; do not reimplement it as one ticket. The local 02A commit `b4034a5` used 221 lines in three files. The reported full check passed with 248 main tests (22 added) and 31 offline stand-helper tests. 02A covers priority, size, strict UTF-8 and report shape. Its `parsed` value is intermediate evidence, not a finished profile verdict.

| Original criterion | Remaining work |
| --- | --- |
| 1 | Retain 02A's priority and validation tests. [15 / 02B](15-python-typescript-reports.md) and [16 / 02C](16-go-runner-reports.md) prove that a parsed outcome uses the pinned profile without changing earlier priority. |
| 2 | 15 provides Python and TypeScript attribution and failure kinds; 16 provides Go, including a build error naming only tests. |
| 3 | 15 verifies 46 archived cases; 16 adds the 33 Go cases and verifies all 79 together, including missing tests and discarded placeholders. Both use server-only normalisation. |

## Comments

- 2026-12-25 UTC — Decided by Dot: retain green 02A as local evidence; 15 extends it with Python and TypeScript, then 16 uses the same common normalisation for Go. Leave 02 claimed until all original criteria pass in group 1.
- 2026-12-25 UTC — Resolved after 02A, 15 and 16 passed together: 79 archived cases through the common bounded outcome path, including limit priority, full TypeScript path removal and Go's missing tests. See [final check and reviews](../map.md#group-1-verification-and-review).
