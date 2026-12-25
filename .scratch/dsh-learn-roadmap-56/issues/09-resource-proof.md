# 09: Prove the effective resource limits

**What to build:** Through the same check lifecycle, collect the eight resource observations for whichever profile is first: time, memory, CPU, processes, disk, files, output and report. Check the agreed shared-memory and message-queue boundary as part of the writable-area proof, without adding status entries.

**Blocked by:** [20](20-bounded-proof-evidence.md) — typed bounded fixture evidence through the existing lifecycle. Independent of 08 after 20.

**Status:** ready-for-agent

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:37–38,47–48,55` — D4/D5, T2/T3 and criterion 2.
- `docs/contracts/exercises.md:2544–2555,2566–2575,2856–2865,2903–2916` — named resource observations, limits and outcome priority.
- `.scratch/dsh-learn-roadmap-03/evidence.mjs:135–137,184–186,192–197` — bounded container-local observations, exact owned Engine metadata and marker decoding. `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:256–268` — prior measurements and gaps: cumulative CPU is not rate enforcement, end snapshots are not space/ inode limits, and OOM alone does not establish no swap.
- [20](20-bounded-proof-evidence.md) — reuse its fixed internal path and narrow typed result; no external host probe or second driver.

## Expected changes

- `packages/learn/src/host/practice/service/runner/resource-proof.ts`, `resource-fixture.ts`, `space-proof.ts`, `stream-proof.ts` (same `runner/` directory).
- `tests/host/practice/resource-proof.test.ts`.
- Budget: 5 files, up to 275 changed lines, at most 7 code files read in full.

## Acceptance criteria

- [ ] Assert one observation per named resource limit and fail the named check when evidence is absent or not consistent with enforcement. Profile settings alone are not proof; a valid-looking report does not override a measured limit.
- [ ] Harmless fixtures use existing limits and one ordinary Docker lifecycle; check memory without extra swap, bounded space/files and refused shared-memory/message-queue operations as specified. Do not introduce an isolation layer or inspect real data.
- [ ] Substituted observations cover pass, contrary and missing evidence for each name: time, memory, CPU, processes, disk, files, output and report. Include confirmed timeout/OOM priority over an otherwise valid report and independent exact-limit/overflow stream cases. Missing effective CPU, process, swap, writable-area or IPC evidence fails its applicable check; neither an OOM nor a final directory snapshot substitutes for a different measurement. Refused shared-memory and message-queue operations stay part of writable-area evidence, not extra status entries. Physical enforcement is verified only at authorized product check.

## Comments

- 2026-12-25 UTC — Implementation stopped before edits on `5f420bc`. The current `docker-engine.ts:29–42` driver exposes lifecycle notifications, streams, OOM and exit code; `check-output.ts:34–54` handles timeout, OOM and stream limits; `check-run.ts:47–62` returns the outcome and cleanup evidence. No supported source was found for the remaining effective measurements required by this ticket: memory without extra swap, CPU, processes, writable space and inode counts, and shared-memory/message-queue denials. Configured limits and invented driver evidence cannot substitute for those measurements. No tests were run and no implementation commit was made. Ticket remains unresolved; review the evidence boundary before resuming.
