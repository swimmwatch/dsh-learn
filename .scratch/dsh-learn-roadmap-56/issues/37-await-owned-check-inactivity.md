# 37: Await confirmed check inactivity without admitting new work

**Blocked by:** Dot's direct approval. Base `44136d0d14d48c3e99e2f9b67098c8cc75132e51`; [12](12-recover-and-remove.md) consumes this boundary in the same Group 7 integration. No dependency on [36](36-discover-owned-checks.md).

**Status:** ready-for-agent

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `docs/contracts/exercises.md:2801–2825,2840–2842,3008–3014` and `.scratch/dsh-learn-roadmap-56/spec.md:36,38–40,47,58`. In `packages/learn/src/host/practice/service/runner/`, read `check-run.ts:19–45`, the active lifecycle and inactivity decision in `container-run.ts`, and `owned-cleanup.ts:25–44`. Read existing check-lifecycle test assertions only for these cases. No reread of the storage chain.
- Write only `packages/learn/src/host/practice/service/runner/check-run.ts` and `tests/host/practice/runner-active-wait.test.ts`. Forecast ≤150 changed lines, two paths and ≤6 full source reads. Hard caps: 300 changed lines, these paths, 69 lines per production file, 40,000 implementation document bytes and ten full source reads. Preserve existing outcomes; if the runner's 69-line limit prevents the seam, report the exact remainder before moving code. Do not edit the coordinator or profile store.

## Acceptance criteria

- [ ] Use the current owner of the active check to fence admission before waiting and keep it fenced through the caller's removal scope. A successful wait means the owned lifecycle has confirmed inactivity, not merely that a wait timed out, a child exited, or an idle snapshot was observed. Unknown inactivity cannot grant permission to remove or admit new work.
- [ ] Substituted driver tests verify waiting for active work, preventing a new check from overtaking the fenced operation, release after a confirmed lifecycle and managed scope, and denial while inactivity stays unconfirmed. Keep stop and deadline behavior and their evidence unchanged. No new scheduler or cleanup authority.
- [ ] Full check without real Docker or stand. Preserve the exact passing commit for 12, which must wire this seam through existing native IPC and prove that `stopChange` does not interrupt started removal. No standalone recovery framework or production launcher changes.
