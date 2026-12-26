# 09: Prove the effective resource limits

**What to build:** Through the same check lifecycle, collect the eight resource observations for whichever profile is first: time, memory, CPU, processes, disk, files, output and report. Check the agreed shared-memory and message-queue boundary as part of the writable-area proof, without adding status entries.

**Blocked by:** [20](20-bounded-proof-evidence.md) (integrated), Dot's approval of this revision, and the verified [08](08-boundary-proof.md) candidate for serialized writes to the shared proof path. Independent tests may be prepared without editing shared paths.

**Status:** resolved

**Completed by:** [21](21-ipc-denial-evidence.md) and the Group 5 review corrections. Native causal-stop evidence and physical validation remain at adapter wiring and authorized product check.

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:37–38,47–48,55` — D4/D5, T2/T3 and criterion 2.
- `docs/contracts/exercises.md:2544–2555,2566–2575,2856–2865,2903–2916` — named resource observations, limits and outcome priority.
- `.scratch/dsh-learn-roadmap-03/evidence.mjs:135–137,184–186,192–197` — bounded container-local observations, exact owned Engine metadata and marker decoding. `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:256–268` — prior measurements and gaps: cumulative CPU is not rate enforcement, end snapshots are not space/ inode limits, and OOM alone does not establish no swap.
- At `9adf2e0`, `runner/proof-operation.ts:20–26,35–67`, `runner/proof-evidence.ts:1–23`, `runner/check-output.ts:20–54` — the existing fixture, bounded record, ownership and outcome seams. Here `runner/` is `packages/learn/src/host/practice/service/runner/`. Read only changed ranges from 08 as needed after it passes; extend the same record and fixture path, not a second protocol or driver.

## Expected changes

- `runner/proof-operation.ts`, `runner/proof-evidence.ts`, `runner/check-output.ts` (only if needed to expose an existing bounded outcome), `runner/resource-fixture.ts`, `runner/boundary-fixture.ts` only to compose the resource observations into the same command, and `tests/host/practice/resource-proof.test.ts`. Keep the 08 and 20 tests green.
- Hard limits: 300 changed lines, six files, 40,000 bytes of actual implementation documents, ten full code reads and 69 lines per production file. Read only the cited ranges and exact additional definitions needed. Stop with a measured residual if this cannot fit; do not merge a permanently incomplete slice.

## Acceptance criteria

- [ ] Assert one observation per named resource limit and fail the named check when evidence is absent or not consistent with enforcement. Profile settings alone are not proof; a valid-looking report does not override a measured limit.
- [ ] Harmless fixtures use existing limits and one ordinary Docker lifecycle; check memory without extra swap, bounded space/files and refused shared-memory/message-queue operations as specified. Do not introduce an isolation layer or inspect real data.
- [ ] Substituted observations cover pass, contrary and missing evidence for each name: time, memory, CPU, processes, disk, files, output and report. Include confirmed timeout/OOM priority over an otherwise valid report and independent exact-limit/overflow stream cases. Missing effective CPU, process, swap, writable-area or IPC evidence fails its applicable check; neither an OOM nor a final directory snapshot substitutes for a different measurement. Refused shared-memory and message-queue operations stay part of writable-area evidence, not extra status entries. Physical enforcement is verified only at authorized product check.
- [ ] Reuse confirmed lifecycle outcomes and bounded collectors for time and streams. Reuse scoped Task 03 runtime counters and effective cgroup ceilings for memory with no swap, CPU and processes, requiring matching effective evidence instead of launch arguments. For disk/files require effective writable-area capacity and inode observations; IPC requires positive evidence of denial for both operations, not just configured mode. Test unavailable counters and incomplete IPC observations separately. Do not equate archived counters or current sample values with proof of enforcement.

## Comments

- 2026-12-25 UTC — Resolved with `2e56e2f`, 21 and the reviewed corrections. The deadline proof needs a causal stop receipt for the exact container, not ordinary stop success. See [final check and review](../map.md#group-5-verification-and-review).

- 2026-12-25 UTC — Decided by Dot: retain the exact tested candidate `2e56e2fcf1bd633954482b294f743a4572f7982a` above `5c731452cb5b6097395cc1068284571566240417` (six files, +247/−53; 524 main tests, 31 offline helpers, 676/676 branches, exit 0). The fixed deadline, cgroup and collector cases are preserved. `disk` and `files` still require evidence of both IPC denials. That measured remainder is 21; no implementation merge or physical proof yet.

- 2026-12-25 UTC — Implementation stopped before edits on `5f420bc`. The current `docker-engine.ts:29–42` driver exposes lifecycle notifications, streams, OOM and exit code; `check-output.ts:34–54` handles timeout, OOM and stream limits; `check-run.ts:47–62` returns the outcome and cleanup evidence. No supported source was found for the remaining effective measurements required by this ticket: memory without extra swap, CPU, processes, writable space and inode counts, and shared-memory/message-queue denials. Configured limits and invented driver evidence cannot substitute for those measurements. No tests were run and no implementation commit was made. Ticket remains unresolved; review the evidence boundary before resuming.
