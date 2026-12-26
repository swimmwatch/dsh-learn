# 26: Stop and remove only the exact owned check container

**Blocked by:** Dot's direct approval. Start from the exact unmerged [25](25-running-ipc-authorization.md) candidate `07dce0834737f16ad12b886ffa80782308edf5b9`, preserving 22–25 ancestry. This slice does not unblock 10.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `spec.md:38–40` (under `.scratch/dsh-learn-roadmap-56/`) and `docs/contracts/exercises.md:2903–2916,3008–3014` — outcome priority and exact cleanup.
- At the candidate, `owned-objects.ts:21–52`, `owned-cleanup.ts:25–45` and `docker-check-adapter.ts:57–69` (under `packages/learn/src/host/practice/service/runner/`). Read only the paired tests and the relevant official Docker CLI or matching Engine-source excerpts. [Engine stop](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/stop.go#L75-L102) does not make successful stop acknowledgement proof of causal termination.
- Write only adjacent `docker-check-cleanup.ts`, `docker-check-adapter.ts` if needed for existing interface wiring, and `tests/host/practice/docker-check-cleanup.test.ts`. Hard caps: 300 changed lines, these three paths, ten full source reads, 40,000 implementation document bytes and 69 lines per production file. Measure before editing. No new transport, driver, command framework, privileges or host inspection.

## Acceptance criteria

- [ ] Use ordinary Docker facilities with the full immutable container ID. Check both ownership marks immediately before each action; mismatch, uncertainty or a missing object cannot cause a mutation. Stop of an already inactive object is a no-op. Remove only an exact owned inactive container, without force or cascades. Do not select by name, prefix or alias, or claim atomic coordination with independent administrator actions.
- [ ] Verify ordinary stop inactivity and exact removal, preserve errors for the existing cleanup owner, and never replace the check outcome. Substituted regressions cover success, absent or changed identity, already inactive, unconfirmed inactivity, and command failure. Do not synthesize a `StopReceipt` from a successful call, absence or exit code.
- [ ] Full check on the local candidate without real Docker, fixture execution or stand. Keep the candidate unmerged. Causal deadline evidence and restart reconciliation remain separate unresolved requirements; do not wire 10 or change readiness.

## Comments

- 2026-12-25 UTC — Resolved with `f0e5124` and the [reviewed Group 6 integration](../map.md#group-6-verification-and-review). Unconfirmed inactivity cannot release the check slot; no new cleanup authority was added.

- 2026-12-25 UTC — Local candidate `f0e5124f9dcc69e19ef519cbd6f833596fc8c34a` over exact `07dce0834737f16ad12b886ffa80782308edf5b9`: two files, +249/−0. Full check passed with 649 main tests, 31 offline helpers and 842/842 branches. Existing cleanup now confirms inactivity and removal but does not issue a causal receipt. Keep unmerged. [27](27-deadline-stop-evidence.md) proposes the next bounded slice.
