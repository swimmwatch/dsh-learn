# 05: Accept, observe and stop one profile change

**What to build:** Manage one profile change at a time through the typed client. Prove the existing change protocol with substituted operations; actual profile preparation, verification and removal are later consumers of this same boundary.

**Blocked by:** [01](01-local-status.md) — native IPC, authentication and typed client.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:35–36,44–47,54,58` — D2–D3, T2, criteria 1/5; `.scratch/dsh-learn-roadmap/issues/56-closed-container.md:98–113` — Task-specific contract.
- `docs/contracts/exercises.md:2635–2678,2801–2842,2987–3004` — change kinds, typed errors, wait/repeat/stop and lifecycle. `docs/ARCHITECTURE.md:7–24,58–62` — ownership and size.

## Expected changes

- `packages/learn/src/host/practice/service/runner/change-contract.ts`, `change-routes.ts`, `change-coordinator.ts`, `change-observation.ts` (same `runner/` directory).
- `packages/learn/src/host/practice/service/runner-client.ts`; `tests/integration/practice/runner-changes.test.ts`.
- Budget: 6 files, up to 285 changed lines, at most 6 code files read in full.

## Acceptance criteria

- [ ] Authenticated client accepts a valid UUID and declared request through `putChange`; a repeat returns the same change (`200` versus initial `202`), and a different simultaneous change gives `change-in-progress`.
- [ ] `getChange` waits only within the contract and responds on a transition; unknown ID and invalid wait/body/fields return their typed errors. No request can choose an arbitrary image, command or host path.
- [ ] `stopChange` and its repeat return current state; preparing work stops, started removal remains `running`. In-scope operation errors are typed and diagnostics omit paths, file contents and tokens. No production placeholder endpoint or submission API.

## Measured continuation

The tested local base `71028e0662c69faf59b618f28ea2387b94fa371e` used 296 changed lines (278 added, 18 removed) across the six planned files. The reported `pnpm run check` passed with 399 main tests, 31 offline stand-helper tests and 320/320 branches. The fake-operation IPC tests cover admission and repeat (`202`/`200`), concurrent rejection, allowlist and operation errors, `getChange` waits and transition, unknown IDs, and repeatable stop without stopping a started removal. Group 1's bounded reader still limits and decodes the JSON bytes, but 05's client leaves the response body `unknown`.

All three criteria remain open until [18](18-decode-change-replies.md) validates success bodies and typed failures on the client, including malformed replies. That slice does not change request admission, server-owned inputs, wait/stop semantics, the listener or the test seam.

## Comments

- 2026-12-25 UTC — Decided by Dot: use the measured 296-line base instead of compressing tests to the 285-line forecast. For full-file reading, the estimate can accommodate a necessary adjacent interface within the hard limit of ten; the initial read attempt exceeded the estimate but not the hard limit and made no changes. The implementation used three full files and reported 26,467 bytes of ticket document inputs. Preserve the checked base and split only reply decoding and its regression into 18. Leave 05 claimed until the unified group check and review.
- 2026-12-25 UTC — Resolved after 18 and group review verified typed replies, repeat admission, actual transition waits, stop and active change state through the existing IPC. The client allows ten seconds beyond `waitMs`; failed changes do not expose peer diagnostics. See [final check and reviews](../map.md#group-2-verification-and-review).
