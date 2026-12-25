# 17: Connect the owned socket lifecycle to the runner listener

**What to build:** Make the existing authenticated local listener use the prepared owned socket address from 13. Retain one path owner for the life of the listener; release it on a normal stop and on bind failure. Preserve 14's change dispatch and the approved local-only API.

**Blocked by:** Integration of 13's exact tested slice `be3c147` and [14](14-bounded-runner-dispatch.md) (the same listener file), plus Dot's direct approval of this revision. Do not wait for 13's status to be resolved or for 15/16.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:34–36,44–47,57–58` — local contract and approved IPC seam; `.scratch/dsh-learn-roadmap/issues/56-closed-container.md:100–113,128–139` — scope and exact acceptance.
- `docs/contracts/exercises.md:2515–2522,2987–2995` — socket ownership, private handoff and bounded diagnostics. `docs/INTEGRATIONS.md:31–36` — credential and diagnostic boundary.
- At 01A, `packages/learn/src/host/practice/service/runner/local-server.ts:17–53` and `tests/integration/practice/runner-ipc.test.ts:26–90` — listener seam and its regression tests. Read the merged 14 listener at its current lines before editing; do not revert its dispatch or tests.
- At `be3c147`, `packages/learn/src/host/practice/service/runner/socket-address.ts:1–62` and `tests/integration/practice/runner-private-handoff.test.ts:1–162` — prepared address, identity-checked cleanup and fake-only test conventions.

## Expected changes

- `packages/learn/src/host/practice/service/runner/local-server.ts`; `packages/learn/src/host/practice/service/runner/listener-lifecycle.ts` only if needed to keep the shared listener under the 69-line production limit.
- `tests/integration/practice/runner-ipc.test.ts` only for lifecycle call sites; `tests/integration/practice/runner-listener-lifecycle.test.ts` for the end-to-end regression.
- Budget: at most 4 files and 160 changed lines, at most 7 code files read in full. Keep 14's files and dispatch tests intact except for the required lifecycle attachment in the shared listener.

## Acceptance criteria

- [ ] An overlong default Unix address starts the real authenticated listener using 13's private fallback. With fake credentials the status client can read it; the same listener retains 14's dispatch, no network listener, no extra route and no Windows runtime claim.
- [ ] Stop closes the listener before releasing its owned path. A bind failure releases only the prepared owned path. Test both outcomes and verify unrelated paths remain; no second allocator or cleanup owner.
- [ ] Tests use only fake credentials and show no secret in errors, logs or replies. Run the existing IPC regressions and full `pnpm run check` without changing coverage floors or using DSH, Docker or a stand.

## Comments

- 2026-12-25 UTC — Resolved with `cca07ee` and the final single-allocator correction: the real Unix listener uses the owned fallback, waits for close before cleanup, and preserves unrelated paths and listener on bind failure. Windows runtime verification is not claimed. See [final check and reviews](../map.md#group-1-verification-and-review).
