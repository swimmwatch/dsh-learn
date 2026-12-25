# 09: Prove the effective resource limits

**What to build:** Through the same check lifecycle, collect the eight resource observations for whichever profile is first: time, memory, CPU, processes, disk, files, output and report. Check the agreed shared-memory and message-queue boundary as part of the writable-area proof, without adding status entries.

**Blocked by:** [07](07-check-result.md) — the bounded check and outcome path. No dependency on ticket 08.

**Status:** ready-for-agent

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:37–38,47–48,55` — D4/D5, T2/T3 and criterion 2.
- `docs/contracts/exercises.md:2544–2555,2566–2575,2856–2865,2903–2916` — named resource observations, limits and outcome priority.
- `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:209–220,256–268` — measured profile settings and evidence gaps; `docs/business-logic/code-practice.md:329–343` — LIMIT-03/04/07/13/15/16.

## Expected changes

- `packages/learn/src/host/practice/service/runner/resource-proof.ts`, `resource-fixture.ts`, `space-proof.ts`, `stream-proof.ts` (same `runner/` directory).
- `tests/host/practice/resource-proof.test.ts`.
- Budget: 5 files, up to 275 changed lines, at most 7 code files read in full.

## Acceptance criteria

- [ ] Assert one observation per named resource limit and fail the named check when evidence is absent or not consistent with enforcement. Profile settings alone are not proof; a valid-looking report does not override a measured limit.
- [ ] Harmless fixtures use existing limits and one ordinary Docker lifecycle; check memory without extra swap, bounded space/files and refused shared-memory/message-queue operations as specified. Do not introduce an isolation layer or inspect real data.
- [ ] Substituted Docker and bounded streams exercise pass and failure; actual resource enforcement, including both IPC denials in all three images, runs at product check only.
