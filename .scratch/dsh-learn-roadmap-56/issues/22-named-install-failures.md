# 22: Preserve safe named readiness failures through change IPC

**Blocked by:** Dot's direct approval. Group 6 prerequisite for [10](10-profile-readiness.md); independent of [23](23-native-check-adapter.md).

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs

- `spec.md:36–37,54–55` (under `.scratch/dsh-learn-roadmap-56/`) and `docs/contracts/exercises.md:2544–2555,2635–2653,2801–2825` — failed change reason, restriction and control names, existing typed reply.
- `change-coordinator.ts:40–57`, `change-observation.ts:17–36`, `change-reply.ts:35–69` and the reason field in `change-contract.ts` (`packages/learn/src/host/practice/service/runner/`). The coordinator and decoder each substitute a generic failure today.

## Expected changes

- `change-coordinator.ts`, `change-reply.ts` and `change-contract.ts` in the same runner directory; `change-observation.ts` only if a terminal update needs it; `tests/integration/practice/runner-changes.test.ts` and `tests/integration/practice/runner-change-replies.test.ts`. Forecast 150 changed lines in up to six files; hard 300 lines, six files, ten full code reads, 40,000 document bytes and 69 lines per production file. Count new excerpts before reading.

## Acceptance criteria

- [ ] An allowlisted named restriction or control failure survives the existing reply round trip using the existing `reason` field. No new method, route or public wire field. Unknown failures and unrecognised reasons retain the safe generic fallback; never pass raw exceptions, commands, paths or file contents through.
- [ ] Assert the round trip, generic fallback and unchanged accepted, stopped and completed replies on existing IPC and decoder seams. Run the full check with substituted dependencies; no Docker or live stand.

## Comments

- 2026-12-25 UTC — Resolved with `65b9121` and the [reviewed Group 6 integration](../map.md#group-6-verification-and-review). Named safe failures cross the existing IPC; unknown reasons remain generic.
