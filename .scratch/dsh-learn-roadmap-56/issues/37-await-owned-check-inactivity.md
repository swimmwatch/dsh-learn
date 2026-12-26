# 37: Await confirmed check inactivity without admitting new work

**Blocked by:** Dot's direct approval of the revised write set. Resume from the tested partial `c319e5bb369e7af78b96bc4a125482c8e36e9f6b` atop `44136d0d14d48c3e99e2f9b67098c8cc75132e51`; [12](12-recover-and-remove.md) consumes this boundary in the same Group 7 integration. No dependency on [36](36-discover-owned-checks.md).

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `docs/contracts/exercises.md:2801–2825,2840–2842,3008–3014` and `.scratch/dsh-learn-roadmap-56/spec.md:36,38–40,47,58`. In `packages/learn/src/host/practice/service/runner/`, read `check-run.ts:19–45`, the active lifecycle and inactivity decision in `container-run.ts`, and `owned-cleanup.ts:25–44`. Read existing check-lifecycle test assertions only for these cases. No reread of the storage chain.
- Proposed write set: `check-run.ts`, `container-run.ts`, an adjacent `check-report.ts` only for moving existing report preparation/projection, and `tests/host/practice/runner-active-wait.test.ts`. Short source paths refer to `packages/learn/src/host/practice/service/runner/`. Forecast ≤210 changed lines including the retained 41, four paths and ≤6 full source reads for the remaining work. Hard caps: 300 changed lines including tests, these paths, 69 lines per production file, 40,000 implementation document bytes and ten full source reads. Premeasure inputs. Do not edit the coordinator or profile store.
- At the partial, `container-run.ts:38–66` owns the inactivity decision; expose a read of that existing decision, not a reconstruction from stop, exit or cleanup failures. `check-run.ts` is already 69 lines; the projected 85 lines without extraction motivate moving only existing report work. Proposed handoff is one scoped operation on the same check owner: set the admission fence before awaiting the active lifecycle, check confirmed inactivity, and hold the fence through the supplied removal scope. No callback on unknown, no new cleanup owner.

## Acceptance criteria

- [ ] Use the current owner of the active check to fence admission before waiting and keep it fenced through the caller's removal scope. A successful wait means the owned lifecycle has confirmed inactivity, not merely that a wait timed out, a child exited, or an idle snapshot was observed. Unknown inactivity cannot grant permission to remove or admit new work.
- [ ] Substituted driver tests verify waiting for active work, preventing a new check from overtaking the fenced operation, release after a confirmed lifecycle and managed scope, and denial while inactivity stays unconfirmed. Keep stop and deadline behavior and their evidence unchanged. No new scheduler or cleanup authority.
- [ ] Full check without real Docker or stand. Preserve the exact passing commit for 12, which must wire this seam through existing native IPC and prove that `stopChange` does not interrupt started removal. No standalone recovery framework or production launcher changes.

## Comments

- The first pass retained only a regression at `c319e5bb369e7af78b96bc4a125482c8e36e9f6b` (+41 lines, one test file, no production changes). Full check exit 0: 791 main tests, 31 offline helpers, 1247/1247 branches. Normal exit and an empty failure list do not prove inactivity; ownership mismatch leaves the object untouched and new work denied. Keep the candidate unmerged and retain this test when implementing the approved remainder.
- Resolved with `adbd309` and the [reviewed Group 7 integration](../map.md#group-7-verification-and-review). The same check owner confirms inactivity and holds the fence through removal and its terminal publication.
