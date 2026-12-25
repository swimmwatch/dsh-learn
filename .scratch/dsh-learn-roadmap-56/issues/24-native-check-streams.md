# 24: Attach bounded streams and confirm the owned check lifecycle

**Blocked by:** Dot's direct approval. Start from the exact unmerged [23](23-native-check-adapter.md) candidate `92cd3e7dfae8a5a961beb4a44d4aed531a06a528`. Preserve both implementation commits and the tested 22 ancestry. This slice does not unblock 10 by itself.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `spec.md:38–40,44–47` (under `.scratch/dsh-learn-roadmap-56/`) and `docs/contracts/exercises.md:2844–2865,2903–2916` — restricted lifecycle, stream bounds, exact ownership and outcome priority.
- At the candidate, `docker-engine.ts:15–42`, the exact ownership and state checks in `docker-check-adapter.ts`, create/reconciliation contract in `docker-check-create.ts`, and the corresponding stubs in `tests/host/practice/docker-check-adapter.test.ts`. Read only the affected definitions and test cases. Cite exact applicable official Docker CLI or matching Engine-source excerpts before choosing the attach/start/wait sequence; no custom transport or command framework.
- Write only `docker-check-streams.ts` (adjacent to the runner adapter), `docker-check-adapter.ts`, `docker-engine.ts` if needed for existing interface wiring, and `tests/host/practice/docker-check-streams.test.ts`. Hard caps: 300 changed lines, these four paths, ten full source reads, 40,000 implementation document bytes and 69 lines per production file. Measure before editing. Stop with a tested slice and exact remaining gap if the source cannot establish the sequence or the caps do not fit.

## Acceptance criteria

- [ ] Use the existing driver seam and ordinary native facilities for an exact immutable container ID. Check both ownership marks at each affected action boundary; missing or changed identity must not permit launch or attachment. Do not select by name, prefix or alias or claim atomic coordination with independent administrator actions. Keep the prior unknown-create safeguards.
- [ ] Establish attachment before start, confirm actual start and exit once, drain stdout and stderr independently using the existing bounds, and preserve the ordinary outcome priority and late-drain behavior. Test successful order, mismatched and absent ownership, failed or uncertain attachment/start, bounded input and both output boundaries, and incomplete terminal evidence with substituted commands and streams. A mere CLI acknowledgement is not proof of running or termination.
- [ ] Run the full check on the combined local candidate, without real Docker, fixture execution or stand. Do not grant IPC permission or synthesize causal stop evidence in this slice. Running-state IPC authorization, owned stop/removal, causal deadline receipt and restart reconciliation remain outside 24. Keep the implementation unmerged pending the complete adapter and the single Group 6 review.

## Comments

- 2026-12-25 UTC — Resolved with `d6b7ad6` and the [reviewed Group 6 integration](../map.md#group-6-verification-and-review). Substituted checks cover attachment and independent stream bounds; the recorded CLI limitation remains.

- 2026-12-25 UTC — Local candidate `d6b7ad61ab5be11396f9ac22ddc9489913c81dc4` over `92cd3e7dfae8a5a961beb4a44d4aed531a06a528`: three files, +296/−3; full check passed, 612 main tests, 31 offline helpers, 802/802 branches. Retain the unmerged candidate. [CLI attach/start](https://github.com/docker/cli/blob/v29.1.3/cli/command/container/start.go) and [Engine attachment](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/attach.go) establish order, not transport completeness: [StdCopy](https://github.com/moby/moby/blob/docker-v29.1.3/api/pkg/stdcopy/stdcopy.go) can return without reporting a partial frame at EOF. Observable failures, strict report validation and observed limit precedence are preserved. A report completion check is a possible separately measured follow-up, not a claim that stderr delivery can be proven. No physical Docker was run.
