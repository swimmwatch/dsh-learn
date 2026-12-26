# 35: Preserve completed profile facts and invalidate stale Engine proof

**Blocked by:** Dot's direct approval and bounded independent verification of the preserved [33](33-runner-restart-state.md) candidate `ced0f913be2234cf534d28f2a3313f3764de447f`. Keep its exact [34](34-runner-private-state-file.md) ancestor and existing IPC regressions. This is the measured remainder of 33, not a second recovery owner.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- At the pinned candidate read `restore-runner-state.ts:18–44` (the save path replaces only `changes`), `profile-state.ts:14–18,32–65` (profiles remain in memory), and only proof observation and record initialization in `verify-profile.ts` and `profile-proof.ts`. Use the exposed state type from 34; do not reread its codec or file tests. Short paths refer to `packages/learn/src/host/practice/service/runner/`.
- Read `.scratch/dsh-learn-roadmap-56/spec.md:34–40,47,57–58`, `.scratch/dsh-learn-roadmap/issues/56-closed-container.md:79–96`, and `.scratch/dsh-learn-roadmap/issues/31-execution-build-consent.md:32–34,126–128` for ownership. Read only the affected IPC setup and cases in `tests/integration/practice/runner-recovery.test.ts` and the proof renewal assertions in `tests/integration/practice/runner-verify.test.ts`. Premeasure unique excerpts; do not reopen earlier broad inputs.
- Write only `restore-runner-state.ts`, `profile-state.ts`, `profile-proof.ts`, `verify-profile.ts` and `tests/integration/practice/runner-recovery.test.ts`. Hard caps: 300 changed lines across these five paths, 69 lines per resulting production file, 40,000 implementation document bytes and ten full code reads. The baseline state owner is already 67 lines and profile composition 66; stop with an exact measured blocker if the confirmed path cannot fit. No new lock, file, persistence framework, dependency or public operation.

## Acceptance criteria

- [ ] Use the single 34 file and 33 write queue to restore validated completed profile facts and proof, and persist their changes. A completed change must not advertise a new profile or proof unless the corresponding snapshot is confirmed. Unconfirmed writes must not appear successful; do not drop previously confirmed facts on a failed or stopped operation. Keep the existing accepted ID, new-ID retry, no replay, and uncertainty regressions.
- [ ] In sequential native IPC tests using temporary caller-owned state and substituted Docker, finish a profile, restart with the same Engine and observe the qualified profile without rerunning its controls. Observe a changed Engine, suppress stale readiness, persist invalidation, and restart again to show that stale proof cannot revive even if the old version is observed again. A successful explicit `verify` restores proof for the current Engine without downloading or rerunning successful controls. Check the full candidate with unchanged gates, including offline helpers.
- [ ] Do not turn on production file writes on a bare path, random listener address, or assumed ownership. Roadmap Task 31 owns production process admission and must establish stable private state-directory ownership and serialized lifetimes before enabling the runner boundary. Task 56 owns the data and restoration rules. Do not add a second launcher, change the existing socket API, use course-store records, or assume concurrent-process or power-loss guarantees. No real Docker or stand during implementation.

## Comments

- Resolved with `44136d0` and the [reviewed Group 7 corrections](../map.md#group-7-verification-and-review). Completed facts survive restart, durable invalidation prevents stale proof from returning, and uncertain writes do not publish replacement facts. Production admission stays with roadmap Task 31.
