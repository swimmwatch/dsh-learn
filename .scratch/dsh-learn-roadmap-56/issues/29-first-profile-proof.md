# 29: Run and record all first-profile proof observations

**Blocked by:** Dot's direct approval. Start from the exact unmerged [10](10-profile-readiness.md) candidate `4717839120a66c539e01f7c95bc50234e4b5bf6c`; preserve the verified adapter and all prior commits. This slice does not qualify a profile or close 10.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `.scratch/dsh-learn-roadmap-56/spec.md:36–40,54–56` and `docs/contracts/exercises.md:2529–2555,2635–2653` — first-profile ordering, exact Engine version and proof semantics.
- At the candidate, `profile-state.ts:16–24,26–62`, `check-run.ts` exported runner methods only, `proof-operation.ts:20–45`, and the proof fields in `engine-status.ts` and `status-contract.ts`, under `packages/learn/src/host/practice/service/runner/`. Read only the affected cases in `tests/integration/practice/runner-install-profile.test.ts` and, if needed, the existing proof-mode test assertions. Do not reread archives; fixed controls are outside this slice.
- Write only `profile-state.ts`, an adjacent `profile-proof.ts` if needed to fit the existing orchestration, `engine-status.ts` only to expose the existing proof fields, and `tests/integration/practice/runner-install-profile.test.ts`. Hard caps: 300 changed lines, these four paths, 40,000 implementation document bytes, ten full code reads (including split excerpts that cover a whole file) and 69 lines per production file. No public wire change.

## Acceptance criteria

- [ ] Through native IPC with substituted commands and streams, invoke existing boundary, resource and deadline modes sequentially for the selected shipped profile. Preserve cancellation and ordered lifecycle. Require all 13 named observations exactly once; missing, contradictory or failed evidence stops the sequence with its safe named reason. Never infer a pass from configuration or a placeholder.
- [ ] Only complete proof can record the existing proof timestamp for the exact observed Engine version. Verify observable status and named failure; failed, stopped or invalidated evidence leaves proof unset for that Engine. No controls run and no profile becomes ready in this slice. Preserve exact pull and stop/layer regressions.
- [ ] Full check on the local candidate without real Docker, fixture execution or stand. Keep unmerged until 10's remaining controls and late download-failure handling are complete. No restart recovery, renewal, physical proof or Group 7 work.

## Comments

- 2026-12-25 UTC — Resolved with `5408f45` and the [reviewed corrections](../map.md#group-6-verification-and-review). An Engine version change discards stale proof and the next install must obtain current proof before controls.
