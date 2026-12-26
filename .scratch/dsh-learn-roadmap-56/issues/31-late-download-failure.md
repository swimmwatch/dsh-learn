# 31: Preserve typed failures discovered during pinned download

**Blocked by:** Dot's direct approval. This is the existing [10](10-profile-readiness.md) download contract, not another transport. Start from the exact tested 10 chain; serialize changes to the install composition when needed.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `docs/contracts/exercises.md:2657–2662,2815,2823–2825,2996–3004` and `.scratch/dsh-learn-roadmap-56/spec.md:36–37` — exact pin, accepted change, and typed errors. At `4717839`, `install-profile.ts:20–32` discards diagnostics and throws a generic failure; existing `change-contract.ts:52–57`, coordinator failure mapping and `change-reply.ts:55–64` own the terminal reason. Read only paired test cases and narrow official source excerpts needed to establish an allowlisted condition; do not assume wording or exit values without evidence.
- Proposed write set under `packages/learn/src/host/practice/service/runner/`: `install-profile.ts`, `change-contract.ts`, `change-coordinator.ts`, `change-reply.ts` only as needed; `tests/integration/practice/runner-install-profile.test.ts` and `tests/integration/practice/runner-change-replies.test.ts`. Hard caps: 300 changed lines, these six paths, ten full code reads including aggregate excerpts, 40,000 implementation document bytes and 69 lines per production file. No public wire field, route or retry framework.

## Acceptance criteria

- [ ] Preserve the existing synchronous admission errors. Once accepted, keep the same change ID and carry a safe allowlisted terminal reason for source-supported missing pinned digest, storage exhaustion or Engine unavailability through the existing `reason` field. Unknown, contradictory or ambiguous observations stay generic. Never propagate raw Docker output, credentials, paths or arbitrary strings, or try a substitute image.
- [ ] Substituted native IPC tests cover each supported late category, generic fallback and cancellation without changing an accepted or stopped reply. Keep existing named isolation/control failures and downloaded layers. Run the full check without Docker, fixture execution or stand and keep unmerged pending the combined Group 6 review.

## Comments

- 2026-12-25 UTC — Resolved with `74f743c`, `43b8c31` and the [reviewed corrections](../map.md#group-6-verification-and-review). The typed terminal reason is retained across existing IPC; ambiguous diagnostics remain generic and raw output is not exposed.
